-- ============================================================================
-- CBS Inter College V4 — Service-Role-Only Public RPC Wrappers
-- PostgREST exposes `public` schema, not `cbs_internal`.
-- All 3 functions are revoked from public/anon/authenticated and granted ONLY to service_role.
-- ============================================================================

create or replace function public.submit_admission_atomic(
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
language sql
set search_path = ''
as $$
  select * from cbs_internal.submit_admission_atomic(
    p_reference_no, p_student_name, p_parent_name, p_parent_phone, p_applying_class, p_session_name, p_message
  );
$$;

revoke all on function public.submit_admission_atomic(text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_admission_atomic(text, text, text, text, text, text, text) to service_role;

create or replace function public.submit_complaint_atomic(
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
language sql
set search_path = ''
as $$
  select * from cbs_internal.submit_complaint_atomic(
    p_reference_no, p_name, p_phone, p_email, p_category, p_description
  );
$$;

revoke all on function public.submit_complaint_atomic(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_complaint_atomic(text, text, text, text, text, text) to service_role;

create or replace function public.check_rate_limit(
  p_key text,
  p_window_seconds integer,
  p_max_hits integer
)
returns boolean
language sql
set search_path = ''
as $$
  select cbs_internal.check_rate_limit(p_key, p_window_seconds, p_max_hits);
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
