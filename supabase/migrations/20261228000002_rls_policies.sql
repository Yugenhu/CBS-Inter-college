-- =============================================================================
-- CBS Inter College — Stage B Migration 002: Row Level Security (RLS)
-- Strictly follows Supabase Security Best Practices:
--  - RLS enabled on EVERY table in public & cbs_internal
--  - Explicit TO authenticated / TO anon clauses (NO deprecated auth.role())
--  - Never trusts user_metadata JWT claims (reads server-managed DB roles)
--  - Helper SECURITY DEFINER functions live in non-exposed cbs_internal schema
--  - UPDATE policies always include both USING and WITH CHECK
-- =============================================================================

-- Helper functions inside non-exposed schema cbs_internal
create or replace function cbs_internal.current_role_code()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select r.code
  from public.profiles p
  join public.roles r on r.id = p.role_id
  where p.id = (select auth.uid())
    and p.is_active = true
  limit 1;
$$;

create or replace function cbs_internal.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(cbs_internal.current_role_code() = 'admin', false);
$$;

create or replace function cbs_internal.is_admin_or_principal()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(cbs_internal.current_role_code() in ('admin', 'principal'), false);
$$;

create or replace function cbs_internal.current_teacher_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.teachers
  where profile_id = (select auth.uid())
    and approval_status = 'approved'
  limit 1;
$$;

create or replace function cbs_internal.current_student_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.students where profile_id = (select auth.uid()) limit 1;
$$;

create or replace function cbs_internal.teacher_assigned_section(p_section_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.teacher_assignments ta
    where ta.teacher_id = cbs_internal.current_teacher_id()
      and ta.section_id = p_section_id
  );
$$;

create or replace function cbs_internal.parent_owns_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.student_parents sp
    join public.parents par on par.id = sp.parent_id
    where par.profile_id = (select auth.uid())
      and sp.student_id = p_student_id
  );
$$;

revoke execute on all functions in schema cbs_internal from public, anon;
grant execute on all functions in schema cbs_internal to authenticated, service_role;

-- Explicit table grants (least privilege for Data API)
grant select on public.roles, public.academic_sessions, public.classes, public.sections, public.subjects,
  public.notices, public.gallery_items, public.documents, public.calendar_events,
  public.facilities, public.leadership_profiles, public.principal_message, public.fee_structures,
  public.public_teachers_directory
  to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on public.audit_logs from anon, authenticated;
grant insert on public.audit_logs to authenticated;

-- Enable RLS on ALL tables
do $$
declare
  t record;
begin
  for t in
    select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security;', t.tablename);
  end loop;
end $$;

alter table cbs_internal.rate_limits enable row level security;

-- ---- Reference & Public CMS Tables ----
create policy "roles_read_auth" on public.roles for select to authenticated using (true);
create policy "permissions_admin" on public.permissions for all to authenticated using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());
create policy "role_perms_admin" on public.role_permissions for all to authenticated using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "sessions_read_all" on public.academic_sessions for select to anon, authenticated using (true);
create policy "sessions_admin_write" on public.academic_sessions for all to authenticated using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "classes_read_all" on public.classes for select to anon, authenticated using (true);
create policy "classes_admin_write" on public.classes for all to authenticated using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "sections_read_all" on public.sections for select to anon, authenticated using (true);
create policy "sections_admin_write" on public.sections for all to authenticated using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "subjects_read_all" on public.subjects for select to anon, authenticated using (true);
create policy "subjects_admin_write" on public.subjects for all to authenticated using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

-- Public notices / calendar / facilities / gallery / docs / leadership / principal
create policy "notices_public_read" on public.notices for select to anon, authenticated
  using (is_published = true or cbs_internal.is_admin_or_principal());
create policy "notices_admin_write" on public.notices for all to authenticated
  using (cbs_internal.is_admin_or_principal()) with check (cbs_internal.is_admin_or_principal());

create policy "gallery_public_read" on public.gallery_items for select to anon, authenticated
  using ((is_published = true and has_photo_consent = true) or cbs_internal.is_admin_or_principal());
create policy "gallery_admin_write" on public.gallery_items for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "documents_public_read" on public.documents for select to anon, authenticated
  using (is_public = true or cbs_internal.is_admin_or_principal() or cbs_internal.current_role_code() in ('teacher','student','parent'));
create policy "documents_admin_write" on public.documents for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "calendar_public_read" on public.calendar_events for select to anon, authenticated
  using (is_published = true or cbs_internal.is_admin_or_principal());
create policy "calendar_admin_write" on public.calendar_events for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "facilities_public_read" on public.facilities for select to anon, authenticated
  using (is_confirmed = true or cbs_internal.is_admin_or_principal());
create policy "facilities_admin_write" on public.facilities for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "leadership_public_read" on public.leadership_profiles for select to anon, authenticated
  using (is_published = true or cbs_internal.is_admin_or_principal());
create policy "leadership_admin_write" on public.leadership_profiles for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "principal_msg_public_read" on public.principal_message for select to anon, authenticated
  using (is_approved = true or cbs_internal.is_admin_or_principal());
create policy "principal_msg_admin_write" on public.principal_message for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "fee_struct_public_read" on public.fee_structures for select to anon, authenticated
  using (is_published = true or cbs_internal.is_admin_or_principal());
create policy "fee_struct_admin_write" on public.fee_structures for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

-- ---- Profiles ----
create policy "profiles_select" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or cbs_internal.is_admin_or_principal());
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or cbs_internal.is_admin())
  with check ((id = (select auth.uid()) and role_id = (select p.role_id from public.profiles p where p.id = (select auth.uid()))) or cbs_internal.is_admin());
create policy "profiles_admin_insert" on public.profiles for insert to authenticated
  with check (cbs_internal.is_admin());

-- ---- Students, Parents, Teachers ----
create policy "students_select" on public.students for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or profile_id = (select auth.uid())
    or cbs_internal.parent_owns_student(id)
    or cbs_internal.teacher_assigned_section(section_id)
  );
create policy "students_admin_write" on public.students for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "parents_select" on public.parents for select to authenticated
  using (profile_id = (select auth.uid()) or cbs_internal.is_admin_or_principal());
create policy "parents_admin_write" on public.parents for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "student_parents_select" on public.student_parents for select to authenticated
  using (cbs_internal.is_admin_or_principal() or cbs_internal.parent_owns_student(student_id) or student_id = cbs_internal.current_student_id());
create policy "student_parents_admin_write" on public.student_parents for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "teachers_select" on public.teachers for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or profile_id = (select auth.uid())
    or (approval_status = 'approved' and is_public_directory = true)
  );
create policy "teachers_self_insert" on public.teachers for insert to anon, authenticated
  with check (approval_status = 'pending' and is_public_directory = false);
create policy "teachers_admin_write" on public.teachers for update to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "teacher_assign_select" on public.teacher_assignments for select to authenticated
  using (cbs_internal.is_admin_or_principal() or teacher_id = cbs_internal.current_teacher_id());
create policy "teacher_assign_admin_write" on public.teacher_assignments for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

-- ---- Admissions (public intake via Edge Function; admin/principal read) ----
create policy "admissions_staff_read" on public.admission_applications for select to authenticated
  using (cbs_internal.is_admin_or_principal());
create policy "admissions_admin_write" on public.admission_applications for update to authenticated
  using (cbs_internal.is_admin_or_principal()) with check (cbs_internal.is_admin_or_principal());

-- ---- Attendance ----
create policy "attendance_select" on public.attendance_records for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or student_id = cbs_internal.current_student_id()
    or cbs_internal.parent_owns_student(student_id)
    or cbs_internal.teacher_assigned_section(section_id)
  );
create policy "attendance_teacher_write" on public.attendance_records for insert to authenticated
  with check (cbs_internal.is_admin() or cbs_internal.teacher_assigned_section(section_id));
create policy "attendance_teacher_update" on public.attendance_records for update to authenticated
  using (cbs_internal.is_admin() or cbs_internal.teacher_assigned_section(section_id))
  with check (cbs_internal.is_admin() or cbs_internal.teacher_assigned_section(section_id));

create policy "teacher_att_read" on public.teacher_attendance for select to authenticated
  using (cbs_internal.is_admin_or_principal() or teacher_id = cbs_internal.current_teacher_id());
create policy "teacher_att_admin_write" on public.teacher_attendance for all to authenticated
  using (cbs_internal.is_admin_or_principal()) with check (cbs_internal.is_admin_or_principal());

-- ---- Homework & Submissions ----
create policy "homework_select" on public.homework for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or cbs_internal.teacher_assigned_section(section_id)
    or exists (select 1 from public.students s where s.id = cbs_internal.current_student_id() and s.section_id = homework.section_id)
    or exists (select 1 from public.students s where cbs_internal.parent_owns_student(s.id) and s.section_id = homework.section_id)
  );
create policy "homework_teacher_insert" on public.homework for insert to authenticated
  with check (cbs_internal.is_admin() or (teacher_id = cbs_internal.current_teacher_id() and cbs_internal.teacher_assigned_section(section_id)));
create policy "homework_teacher_update" on public.homework for update to authenticated
  using (cbs_internal.is_admin() or teacher_id = cbs_internal.current_teacher_id())
  with check (cbs_internal.is_admin() or teacher_id = cbs_internal.current_teacher_id());

create policy "submissions_select" on public.assignment_submissions for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or student_id = cbs_internal.current_student_id()
    or cbs_internal.parent_owns_student(student_id)
    or exists (select 1 from public.homework h where h.id = assignment_submissions.homework_id and cbs_internal.teacher_assigned_section(h.section_id))
  );
create policy "submissions_student_insert" on public.assignment_submissions for insert to authenticated
  with check (student_id = cbs_internal.current_student_id());
create policy "submissions_teacher_grade" on public.assignment_submissions for update to authenticated
  using (cbs_internal.is_admin() or exists (select 1 from public.homework h where h.id = assignment_submissions.homework_id and cbs_internal.teacher_assigned_section(h.section_id)))
  with check (cbs_internal.is_admin() or exists (select 1 from public.homework h where h.id = assignment_submissions.homework_id and cbs_internal.teacher_assigned_section(h.section_id)));

-- ---- Timetables ----
create policy "timetable_read_auth" on public.timetables for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or teacher_id = cbs_internal.current_teacher_id()
    or cbs_internal.teacher_assigned_section(section_id)
    or exists (select 1 from public.students s where s.id = cbs_internal.current_student_id() and s.section_id = timetables.section_id)
    or exists (select 1 from public.students s where cbs_internal.parent_owns_student(s.id) and s.section_id = timetables.section_id)
  );
create policy "timetable_admin_write" on public.timetables for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

-- ---- Exams & Marks ----
create policy "exams_select" on public.examinations for select to authenticated
  using (status = 'published' or cbs_internal.is_admin_or_principal() or cbs_internal.current_role_code() = 'teacher');
create policy "exams_admin_write" on public.examinations for all to authenticated
  using (cbs_internal.is_admin_or_principal()) with check (cbs_internal.is_admin_or_principal());

create policy "marks_select" on public.exam_marks for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or exists (select 1 from public.examinations e where e.id = exam_marks.examination_id and e.status = 'published' and (student_id = cbs_internal.current_student_id() or cbs_internal.parent_owns_student(student_id)))
    or exists (select 1 from public.students s where s.id = exam_marks.student_id and cbs_internal.teacher_assigned_section(s.section_id))
  );
create policy "marks_teacher_write" on public.exam_marks for insert to authenticated
  with check (cbs_internal.is_admin() or exists (select 1 from public.students s where s.id = exam_marks.student_id and cbs_internal.teacher_assigned_section(s.section_id)));
create policy "marks_teacher_update" on public.exam_marks for update to authenticated
  using (cbs_internal.is_admin() or exists (select 1 from public.students s where s.id = exam_marks.student_id and cbs_internal.teacher_assigned_section(s.section_id)))
  with check (cbs_internal.is_admin() or exists (select 1 from public.students s where s.id = exam_marks.student_id and cbs_internal.teacher_assigned_section(s.section_id)));

-- ---- Fee Transactions ----
create policy "fee_tx_select" on public.fee_transactions for select to authenticated
  using (cbs_internal.is_admin_or_principal() or student_id = cbs_internal.current_student_id() or cbs_internal.parent_owns_student(student_id));
create policy "fee_tx_admin_write" on public.fee_transactions for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

-- ---- Complaints (Internal notes strictly admin/principal!) ----
create policy "complaints_select" on public.complaints for select to authenticated
  using (cbs_internal.is_admin_or_principal() or submitted_by_profile = (select auth.uid()));
create policy "complaints_admin_update" on public.complaints for update to authenticated
  using (cbs_internal.is_admin_or_principal()) with check (cbs_internal.is_admin_or_principal());

create policy "complaint_notes_staff_only" on public.complaint_internal_notes for all to authenticated
  using (cbs_internal.is_admin_or_principal()) with check (cbs_internal.is_admin_or_principal());

create policy "complaint_history_select" on public.complaint_status_history for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or exists (select 1 from public.complaints c where c.id = complaint_status_history.complaint_id and c.submitted_by_profile = (select auth.uid()))
  );
create policy "complaint_history_staff_insert" on public.complaint_status_history for insert to authenticated
  with check (cbs_internal.is_admin_or_principal());

-- ---- Transfer Certificates (public verification strictly via Edge Function!) ----
create policy "tc_admin_only" on public.transfer_certificates for all to authenticated
  using (cbs_internal.is_admin_or_principal()) with check (cbs_internal.is_admin_or_principal());

-- ---- Audit Logs (append-only; admin/principal read) ----
create policy "audit_read_staff" on public.audit_logs for select to authenticated
  using (cbs_internal.is_admin_or_principal());
create policy "audit_insert_self" on public.audit_logs for insert to authenticated
  with check (actor_id = (select auth.uid()));
