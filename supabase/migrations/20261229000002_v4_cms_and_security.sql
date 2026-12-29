-- ============================================================================
-- CBS Inter College V4 — CMS Sync, Atomic Admissions & Privacy Hardening
-- Reversible migration. Preserves all existing records.
-- ============================================================================

-- 1. Add social_links to school_settings if missing
alter table public.school_settings
  add column if not exists social_links jsonb not null default '{}'::jsonb;

-- 2. Helpful index for duplicate admission/complaint window checks
create index if not exists idx_admission_dup_check
  on public.admission_applications (parent_phone, created_at desc);

create index if not exists idx_complaint_dup_check
  on public.complaints (contact_phone, created_at desc);

-- 3. Tighten teachers table RLS — NEVER expose email/phone/proof_doc_path to anon!
drop policy if exists "teachers_anon_public_dir" on public.teachers;
drop policy if exists "teachers_select" on public.teachers;
drop policy if exists "teachers_admin_write" on public.teachers;

-- Authenticated: Admin/Principal or owner can read full row
create policy "teachers_select_authorized" on public.teachers
  for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or (profile_id = (select auth.uid()))
  );

-- Admin can create, update, publish/unpublish, and remove directory profiles
create policy "teachers_admin_all" on public.teachers
  for all to authenticated
  using (cbs_internal.is_admin())
  with check (cbs_internal.is_admin());

-- Public-safe RPC returning ONLY non-PII fields for approved & published faculty
create or replace function public.get_public_teachers()
returns table (
  id uuid,
  full_name text,
  designation text,
  department text,
  qualification text,
  preferred_subjects text,
  preferred_classes text,
  photo_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    t.full_name,
    t.designation,
    t.department,
    t.qualification,
    t.preferred_subjects,
    t.preferred_classes,
    t.photo_path
  from public.teachers t
  where t.approval_status = 'approved'
    and t.is_public_directory = true
  order by t.department asc, t.full_name asc;
$$;

revoke all on function public.get_public_teachers() from public;
grant execute on function public.get_public_teachers() to anon, authenticated;

-- 4. Tighten documents_auth_read so retired student/parent roles and pending users cannot read private docs
drop policy if exists "documents_auth_read" on public.documents;
create policy "documents_auth_read" on public.documents
  for select to authenticated
  using (
    cbs_internal.is_admin_or_principal()
    or cbs_internal.is_approved_teacher()
  );

-- 5. Tighten audit_logs INSERT check so actors cannot spoof actor_id
drop policy if exists "audit_insert_self" on public.audit_logs;
create policy "audit_insert_self" on public.audit_logs
  for insert to authenticated
  with check (actor_id = (select auth.uid()));

-- 6. Atomic Admission Submission RPC (called ONLY by Edge Function service_role)
create or replace function cbs_internal.submit_admission_atomic(
  p_reference_no text,
  p_student_name text,
  p_parent_name text,
  p_parent_phone text,
  p_applying_class text,
  p_session_name text,
  p_message text default null
)
returns table (
  id uuid,
  reference_no text,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.admission_applications%rowtype;
begin
  insert into public.admission_applications (
    reference_no,
    student_name,
    parent_name,
    parent_phone,
    applying_class,
    session_name,
    message,
    status
  ) values (
    p_reference_no,
    p_student_name,
    p_parent_name,
    p_parent_phone,
    p_applying_class,
    p_session_name,
    p_message,
    'received'
  )
  returning * into v_row;

  insert into public.admission_status_history (
    admission_id,
    status,
    public_note
  ) values (
    v_row.id,
    'received',
    'Admission enquiry received by CBS Inter College office.'
  );

  insert into public.notifications (
    recipient_role,
    title,
    message,
    link_path
  ) values (
    'admin',
    'New Admission Enquiry',
    p_applying_class || ' (' || p_session_name || ') enquiry received — Ref: ' || v_row.reference_no,
    '/admin/dashboard#admissions'
  );

  return query select v_row.id, v_row.reference_no, v_row.status, v_row.created_at;
end;
$$;

revoke all on function cbs_internal.submit_admission_atomic(text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function cbs_internal.submit_admission_atomic(text, text, text, text, text, text, text) to service_role;

-- 7. Atomic Grievance Submission RPC (service_role only)
create or replace function cbs_internal.submit_complaint_atomic(
  p_reference_no text,
  p_name text,
  p_phone text,
  p_email text,
  p_category text,
  p_description text
)
returns table (
  id uuid,
  reference_no text,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.complaints%rowtype;
begin
  insert into public.complaints (
    reference_no,
    complainant_name,
    contact_phone,
    contact_email,
    category,
    description,
    status
  ) values (
    p_reference_no,
    p_name,
    p_phone,
    p_email,
    p_category,
    p_description,
    'received'
  )
  returning * into v_row;

  insert into public.complaint_status_history (
    complaint_id,
    status,
    note
  ) values (
    v_row.id,
    'received',
    'Grievance received by CBS Inter College office.'
  );

  insert into public.notifications (
    recipient_role,
    title,
    message,
    link_path
  ) values (
    'admin',
    'New Grievance Submitted',
    p_category || ' — Ref: ' || v_row.reference_no,
    '/admin/dashboard#complaints'
  );

  return query select v_row.id, v_row.reference_no, v_row.status, v_row.created_at;
end;
$$;

revoke all on function cbs_internal.submit_complaint_atomic(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function cbs_internal.submit_complaint_atomic(text, text, text, text, text, text) to service_role;

-- 8. Rate-limit helper RPC (service_role only — atomic upsert preventing race conditions)
create or replace function cbs_internal.check_rate_limit(
  p_key text,
  p_window_seconds integer,
  p_max_hits integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window_start timestamptz;
  v_hits integer;
begin
  v_window_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into cbs_internal.rate_limits (key, window_start, hit_count)
  values (p_key, v_window_start, 1)
  on conflict (key, window_start)
  do update set hit_count = cbs_internal.rate_limits.hit_count + 1
  returning hit_count into v_hits;

  return v_hits <= p_max_hits;
end;
$$;

revoke all on function cbs_internal.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function cbs_internal.check_rate_limit(text, integer, integer) to service_role;

-- 9. Revoke direct anon privileges on public.teachers table just to be doubly sure
revoke select, insert, update, delete on table public.teachers from anon;
