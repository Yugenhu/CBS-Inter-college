-- =============================================================================
-- CBS Inter College — V3 Reversible Migration: Simplified Digital School Platform
-- Preserves all existing data & legacy tables (locks down retired ERP tables).
-- Adds: teacher_applications, admission_status_history, admission_internal_notes,
--       school_settings, notifications, tc_status_history, and strict admin RPCs.
-- =============================================================================

-- 1. Extend admission_applications for V3 tracking & assignment
alter table public.admission_applications
  add column if not exists assigned_to uuid references public.profiles(id) on delete set null,
  add column if not exists public_response text,
  add column if not exists is_archived boolean not null default false;

alter table public.admission_applications drop constraint if exists admission_applications_status_check;
update public.admission_applications set status = 'received' where status = 'new';
alter table public.admission_applications
  add constraint admission_applications_status_check
  check (status in ('received', 'under_review', 'parent_contacted', 'school_visit_scheduled', 'completed', 'closed'));
alter table public.admission_applications alter column status set default 'received';

create table if not exists public.admission_status_history (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references public.admission_applications(id) on delete cascade,
  status text not null,
  public_note text,
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);

create table if not exists public.admission_internal_notes (
  id uuid primary key default gen_random_uuid(),
  admission_id uuid not null references public.admission_applications(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  note text not null,
  created_at timestamptz not null default now()
);

-- 2. Dedicated teacher_applications (strictly separated from public teachers directory)
create table if not exists public.teacher_applications (
  id uuid primary key default gen_random_uuid(),
  reference_no text unique not null,
  user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null,
  phone text not null,
  designation text not null,
  qualification text not null,
  subjects text not null,
  experience_years text,
  photo_path text,
  doc_path text,
  email_verified boolean not null default false,
  approval_status text not null default 'pending_approval'
    check (approval_status in ('pending_email_verification', 'pending_approval', 'under_review', 'approved', 'rejected', 'suspended')),
  admin_public_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_teacher_apps_updated_at on public.teacher_applications;
create trigger trg_teacher_apps_updated_at before update on public.teacher_applications
  for each row execute function cbs_internal.set_updated_at();

create table if not exists public.teacher_application_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.teacher_applications(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  note text not null,
  created_at timestamptz not null default now()
);

-- 3. Extend complaints for V3 statuses & assignment
alter table public.complaints
  add column if not exists is_archived boolean not null default false;
alter table public.complaints drop constraint if exists complaints_status_check;
alter table public.complaints
  add constraint complaints_status_check
  check (status in ('received', 'under_review', 'assigned', 'resolved', 'closed'));

-- 4. Transfer Certificate History
create table if not exists public.tc_status_history (
  id uuid primary key default gen_random_uuid(),
  tc_id uuid not null references public.transfer_certificates(id) on delete cascade,
  status text not null,
  note text,
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);

-- 5. School Settings (CMS editable, public non-sensitive read)
create table if not exists public.school_settings (
  id int primary key default 1 check (id = 1),
  school_name text not null default 'Chandra Bhan Singh Inter College',
  tagline text not null default 'Study. Grow. Rise.',
  address text not null default 'Itbahra, Halua Road, Near Railway Crossing, Gaur Block, Basti, Uttar Pradesh – 272163',
  phone text not null default '+91 98382 80008',
  whatsapp_url text default 'https://wa.me/919838280008',
  email text not null default 'sandeepsinghsingh8008@gmail.com',
  office_hours text not null default 'Mon – Sat · School Hours (confirm with office)',
  admission_banner text default 'Admissions enquiry open for Session 2026–27 (Playway – Class XII).',
  ticker_text text default '[Demo] Admissions enquiry open for Session 2026–27 (Playway – Class XII).',
  udise_code text not null default '09550518726',
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_school_settings_updated_at on public.school_settings;
create trigger trg_school_settings_updated_at before update on public.school_settings
  for each row execute function cbs_internal.set_updated_at();

insert into public.school_settings (id) values (1) on conflict (id) do nothing;

-- 6. Notifications (for Admin & approved Teachers)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_role text check (recipient_role in ('admin', 'teacher')),
  recipient_user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  link_path text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. Helper: is approved active teacher
create or replace function cbs_internal.is_approved_teacher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id = p.role_id
    left join public.teacher_applications ta on ta.user_id = p.id
    where p.id = (select auth.uid())
      and p.is_active = true
      and r.code = 'teacher'
      and (ta.id is null or ta.approval_status = 'approved')
  );
$$;
revoke execute on function cbs_internal.is_approved_teacher() from public, anon;
grant execute on function cbs_internal.is_approved_teacher() to authenticated, service_role;

-- 8. Enable RLS on new V3 tables
alter table public.admission_status_history enable row level security;
alter table public.admission_internal_notes enable row level security;
alter table public.teacher_applications enable row level security;
alter table public.teacher_application_notes enable row level security;
alter table public.tc_status_history enable row level security;
alter table public.school_settings enable row level security;
alter table public.notifications enable row level security;

-- 9. Grants (least privilege)
grant select on public.school_settings to anon, authenticated;
grant select, insert, update, delete on public.admission_status_history, public.admission_internal_notes,
  public.teacher_applications, public.teacher_application_notes, public.tc_status_history,
  public.school_settings, public.notifications to authenticated;

-- 10. Policies for new V3 tables
create policy "adm_hist_staff_read" on public.admission_status_history for select to authenticated
  using (
    cbs_internal.is_admin()
    or exists (select 1 from public.admission_applications a where a.id = admission_status_history.admission_id and a.assigned_to = (select auth.uid()))
  );
create policy "adm_hist_admin_write" on public.admission_status_history for insert to authenticated
  with check (cbs_internal.is_admin());

create policy "adm_notes_admin_only" on public.admission_internal_notes for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

-- Allow assigned teachers to read ONLY their assigned admission enquiries
drop policy if exists "admissions_assigned_teacher_read" on public.admission_applications;
create policy "admissions_assigned_teacher_read" on public.admission_applications for select to authenticated
  using (cbs_internal.is_admin() or (assigned_to = (select auth.uid()) and cbs_internal.is_approved_teacher()));

-- Allow assigned teachers to read ONLY their assigned complaints
drop policy if exists "complaints_assigned_teacher_read" on public.complaints;
create policy "complaints_assigned_teacher_read" on public.complaints for select to authenticated
  using (cbs_internal.is_admin() or (assigned_to = (select auth.uid()) and cbs_internal.is_approved_teacher()));

-- Teacher applications: admin manages all; applicant reads ONLY own row (never internal notes!)
create policy "teacher_apps_select" on public.teacher_applications for select to authenticated
  using (cbs_internal.is_admin() or user_id = (select auth.uid()));
create policy "teacher_apps_admin_update" on public.teacher_applications for update to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "teacher_app_notes_admin_only" on public.teacher_application_notes for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "tc_hist_admin" on public.tc_status_history for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "school_settings_public_read" on public.school_settings for select to anon, authenticated using (true);
create policy "school_settings_admin_write" on public.school_settings for all to authenticated
  using (cbs_internal.is_admin()) with check (cbs_internal.is_admin());

create policy "notifications_select" on public.notifications for select to authenticated
  using (
    recipient_user_id = (select auth.uid())
    or (recipient_role = 'admin' and cbs_internal.is_admin())
    or (recipient_role = 'teacher' and cbs_internal.is_approved_teacher())
  );
create policy "notifications_update_own" on public.notifications for update to authenticated
  using (recipient_user_id = (select auth.uid()) or (recipient_role = 'admin' and cbs_internal.is_admin()))
  with check (recipient_user_id = (select auth.uid()) or (recipient_role = 'admin' and cbs_internal.is_admin()));
create policy "notifications_admin_insert" on public.notifications for insert to authenticated
  with check (cbs_internal.is_admin());

-- Allow anon to read public teachers directory safely (NO email/phone exposed!)
drop policy if exists "teachers_anon_public_dir" on public.teachers;
grant select (id, full_name, designation, department, qualification, preferred_subjects, preferred_classes, photo_path, approval_status, is_public_directory)
  on public.teachers to anon;
create policy "teachers_anon_public_dir" on public.teachers for select to anon
  using (approval_status = 'approved' and is_public_directory = true);

-- Lock down direct anon insert on public.teachers (registration uses Edge Function)
revoke insert on public.teachers from anon;
drop policy if exists "teachers_self_insert" on public.teachers;

-- 11. Lock down RETIRED ERP tables (preserve data safely; zero client API access)
revoke all on public.students, public.parents, public.student_parents,
  public.attendance_records, public.teacher_attendance,
  public.homework, public.assignment_submissions,
  public.timetables, public.examinations, public.exam_marks,
  public.fee_transactions
  from anon, authenticated;

-- 12. Secure Admin RPC for atomic Teacher Approval / Rejection / Suspension / Reactivation
create or replace function cbs_internal.admin_set_teacher_application_status(
  p_application_id uuid,
  p_new_status text,
  p_public_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_app public.teacher_applications%rowtype;
  v_teacher_role_id uuid;
  v_actor uuid := (select auth.uid());
begin
  if not cbs_internal.is_admin() then
    raise exception 'Forbidden: Administrator role required';
  end if;

  if p_new_status not in ('under_review', 'approved', 'rejected', 'suspended') then
    raise exception 'Invalid status';
  end if;

  select * into v_app from public.teacher_applications where id = p_application_id;
  if not found then
    raise exception 'Application not found';
  end if;

  update public.teacher_applications
  set approval_status = p_new_status,
      admin_public_note = p_public_note,
      reviewed_by = v_actor,
      reviewed_at = now()
  where id = p_application_id;

  if v_app.user_id is not null then
    select id into v_teacher_role_id from public.roles where code = 'teacher' limit 1;
    if p_new_status = 'approved' then
      insert into public.profiles (id, role_id, full_name, phone, is_active)
      values (v_app.user_id, v_teacher_role_id, v_app.full_name, v_app.phone, true)
      on conflict (id) do update set role_id = v_teacher_role_id, is_active = true, updated_at = now();

      insert into public.notifications (recipient_user_id, title, message, link_path)
      values (v_app.user_id, 'Account Approved', 'Your CBS Inter College staff account has been approved by the Administrator.', '/teacher/dashboard');
    elsif p_new_status in ('rejected', 'suspended') then
      update public.profiles set is_active = false, updated_at = now() where id = v_app.user_id;
    end if;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (v_actor, 'teacher_application_' || p_new_status, 'teacher_applications', p_application_id::text, jsonb_build_object('ref', v_app.reference_no));

  return jsonb_build_object('ok', true, 'id', p_application_id, 'status', p_new_status);
end;
$$;

revoke execute on function cbs_internal.admin_set_teacher_application_status(uuid, text, text) from public, anon;
grant execute on function cbs_internal.admin_set_teacher_application_status(uuid, text, text) to authenticated;

-- Public wrapper in public schema so PostgREST RPC can invoke it (checks is_admin inside!)
create or replace function public.admin_review_teacher_application(
  p_application_id uuid,
  p_new_status text,
  p_public_note text default null
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select cbs_internal.admin_set_teacher_application_status(p_application_id, p_new_status, p_public_note);
$$;
revoke execute on function public.admin_review_teacher_application(uuid, text, text) from public, anon;
grant execute on function public.admin_review_teacher_application(uuid, text, text) to authenticated;

-- Indexes for fast V3 lookups
create index if not exists idx_adm_status on public.admission_applications(status, created_at desc);
create index if not exists idx_adm_ref on public.admission_applications(reference_no);
create index if not exists idx_adm_hist on public.admission_status_history(admission_id, changed_at);
create index if not exists idx_teacher_apps_status on public.teacher_applications(approval_status, created_at desc);
create index if not exists idx_teacher_apps_ref on public.teacher_applications(reference_no);
create index if not exists idx_notifications_user on public.notifications(recipient_user_id, is_read, created_at desc);
