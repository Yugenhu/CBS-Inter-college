-- =============================================================================
-- CBS Inter College — Stage B Migration 001: Complete Relational Schema
-- Covers all 29 modules (Public Website, Services, Auth, CMS & School ERP)
-- =============================================================================

create extension if not exists "pgcrypto";

-- Non-exposed schema strictly for internal helpers & rate limiting
create schema if not exists cbs_internal;
revoke all on schema cbs_internal from public, anon;
grant usage on schema cbs_internal to authenticated, service_role;

-- Generic updated_at trigger helper (SECURITY INVOKER)
create or replace function cbs_internal.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 1. Roles & Permissions
create table public.roles (
  id uuid primary key default gen_random_uuid(),
  code text unique not null check (code in ('admin', 'principal', 'teacher', 'student', 'parent')),
  label text not null,
  created_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  description text
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

-- 2. User Profiles (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role_id uuid not null references public.roles(id),
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text,
  avatar_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function cbs_internal.set_updated_at();

-- 3. Academic Structure
create table public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false,
  check (ends_on > starts_on)
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  sort_order int not null default 0,
  stream text not null default 'General' check (stream in ('General', 'Science', 'Arts'))
);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  room_label text,
  unique (class_id, name)
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  department text
);

-- 4. People (Students, Parents, Teachers)
create table public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  admission_no text unique not null,
  roll_number int,
  full_name text not null check (char_length(full_name) between 2 and 120),
  section_id uuid references public.sections(id),
  session_id uuid references public.academic_sessions(id),
  medium text not null default 'Hindi' check (medium in ('English', 'Hindi')),
  status text not null default 'active' check (status in ('active', 'transferred', 'alumni', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_students_updated_at before update on public.students
  for each row execute function cbs_internal.set_updated_at();

create table public.parents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null,
  email text,
  created_at timestamptz not null default now()
);

create table public.student_parents (
  student_id uuid not null references public.students(id) on delete cascade,
  parent_id uuid not null references public.parents(id) on delete cascade,
  relationship text not null default 'Guardian',
  is_primary boolean not null default true,
  primary key (student_id, parent_id)
);

create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  employee_code text unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text,
  phone text,
  designation text,
  department text,
  qualification text,
  preferred_subjects text,
  preferred_classes text,
  proof_doc_path text,
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected')),
  is_public_directory boolean not null default false,
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_teachers_updated_at before update on public.teachers
  for each row execute function cbs_internal.set_updated_at();

create table public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  section_id uuid not null references public.sections(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  session_id uuid not null references public.academic_sessions(id) on delete cascade,
  is_class_teacher boolean not null default false,
  unique (teacher_id, section_id, subject_id, session_id)
);

-- 5. Admissions (minimal personal info)
create table public.admission_applications (
  id uuid primary key default gen_random_uuid(),
  reference_no text unique not null,
  student_name text not null check (char_length(student_name) between 2 and 90),
  parent_name text not null check (char_length(parent_name) between 2 and 90),
  parent_phone text not null check (char_length(parent_phone) between 10 and 15),
  applying_class text not null,
  session_name text not null,
  message text,
  status text not null default 'new' check (status in ('new', 'under_review', 'approved', 'waitlisted', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_admissions_updated_at before update on public.admission_applications
  for each row execute function cbs_internal.set_updated_at();

-- 6. Attendance
create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  section_id uuid not null references public.sections(id),
  attendance_date date not null,
  status text not null check (status in ('present', 'absent', 'leave')),
  is_draft boolean not null default false,
  marked_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  unique (student_id, attendance_date)
);
create trigger trg_attendance_updated_at before update on public.attendance_records
  for each row execute function cbs_internal.set_updated_at();

create table public.teacher_attendance (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  attendance_date date not null,
  status text not null check (status in ('present', 'absent', 'leave')),
  marked_by uuid references public.profiles(id),
  unique (teacher_id, attendance_date)
);

-- 7. Homework & Submissions
create table public.homework (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.sections(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  teacher_id uuid not null references public.teachers(id),
  title text not null check (char_length(title) between 3 and 180),
  instructions text,
  attachment_path text,
  due_date date not null,
  created_at timestamptz not null default now()
);

create table public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  homework_id uuid not null references public.homework(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  attachment_path text,
  notes text,
  status text not null default 'submitted' check (status in ('submitted', 'graded', 'late')),
  feedback text,
  submitted_at timestamptz not null default now(),
  unique (homework_id, student_id)
);

-- 8. Timetables
create table public.timetables (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.academic_sessions(id) on delete cascade,
  section_id uuid not null references public.sections(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 1 and 6),
  period_no smallint not null,
  starts_at time not null,
  ends_at time not null,
  subject_id uuid references public.subjects(id),
  teacher_id uuid references public.teachers(id),
  is_break boolean not null default false,
  room_label text,
  check (ends_at > starts_at),
  unique (session_id, section_id, day_of_week, period_no)
);

-- 9. Examinations & Marks
create table public.examinations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.academic_sessions(id),
  name text not null,
  class_id uuid not null references public.classes(id),
  exam_date date,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  approved_by uuid references public.profiles(id)
);

create table public.exam_marks (
  id uuid primary key default gen_random_uuid(),
  examination_id uuid not null references public.examinations(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  max_marks numeric(5,2) not null check (max_marks > 0),
  obtained_marks numeric(5,2) not null check (obtained_marks >= 0),
  grade text,
  entered_by uuid references public.profiles(id),
  check (obtained_marks <= max_marks),
  unique (examination_id, student_id, subject_id)
);

-- 10. Fees
create table public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.academic_sessions(id),
  class_id uuid not null references public.classes(id),
  category text not null,
  amount numeric(10,2) not null check (amount >= 0),
  frequency text not null check (frequency in ('monthly', 'quarterly', 'annual', 'one_time')),
  is_published boolean not null default false
);

create table public.fee_transactions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  fee_structure_id uuid references public.fee_structures(id),
  amount_due numeric(10,2) not null check (amount_due >= 0),
  amount_paid numeric(10,2) not null default 0 check (amount_paid >= 0),
  due_date date not null,
  status text not null check (status in ('paid', 'pending', 'partial', 'overdue')),
  receipt_no text unique,
  paid_at timestamptz,
  recorded_by uuid references public.profiles(id)
);

-- 11. Complaints (internal notes isolated in separate table for zero-leak RLS!)
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  reference_no text unique not null,
  submitted_by_profile uuid references public.profiles(id) on delete set null,
  complainant_name text not null check (char_length(complainant_name) between 2 and 120),
  contact_phone text not null,
  contact_email text,
  category text not null,
  description text not null check (char_length(description) between 15 and 2000),
  attachment_path text,
  assigned_to uuid references public.profiles(id),
  status text not null default 'received' check (status in ('received', 'under_review', 'resolved', 'closed')),
  public_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_complaints_updated_at before update on public.complaints
  for each row execute function cbs_internal.set_updated_at();

create table public.complaint_internal_notes (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  author_id uuid references public.profiles(id),
  note text not null,
  created_at timestamptz not null default now()
);

create table public.complaint_status_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  status text not null,
  note text,
  changed_by uuid references public.profiles(id),
  changed_at timestamptz not null default now()
);

-- 12. Transfer Certificates
create table public.transfer_certificates (
  id uuid primary key default gen_random_uuid(),
  tc_number text unique not null,
  student_id uuid references public.students(id) on delete set null,
  student_name text not null,
  guardian_name text not null,
  last_class text not null,
  session_name text not null,
  issue_date date not null,
  status text not null check (status in ('valid', 'revoked')),
  pdf_path text,
  issued_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 13. Public Website CMS (Modules 01, 02, 04, 05, 06, 07, 09, 13)
create table public.principal_message (
  id uuid primary key default gen_random_uuid(),
  principal_name text not null,
  designation text not null default 'Principal',
  quote_text text,
  message_body text not null,
  photo_path text,
  signature_path text,
  is_approved boolean not null default false,
  approved_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table public.leadership_profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  role_title text not null,
  bio text,
  photo_path text,
  sort_order int not null default 0,
  is_published boolean not null default false
);

create table public.facilities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_path text,
  is_confirmed boolean not null default false,
  sort_order int not null default 0
);

create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.academic_sessions(id),
  event_date date not null,
  title text not null,
  category text not null check (category in ('holiday', 'exam', 'event', 'meeting')),
  description text,
  is_published boolean not null default false
);

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  summary text not null,
  body text not null,
  notice_date date not null default current_date,
  is_pinned boolean not null default false,
  is_important boolean not null default false,
  is_archived boolean not null default false,
  is_published boolean not null default false,
  attachment_path text,
  published_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text,
  category text not null check (category in ('Campus', 'Classrooms', 'Sports', 'Cultural', 'Events')),
  storage_path text not null,
  has_photo_consent boolean not null default false,
  is_published boolean not null default false,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  check (not is_published or has_photo_consent)
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  file_type text not null default 'PDF',
  is_public boolean not null default false,
  storage_path text not null,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 14. Immutable Audit Logs
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 15. Edge Function Rate Limiting Store (non-exposed schema)
create table cbs_internal.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hit_count int not null default 1,
  primary key (key, window_start)
);

-- Safe Public View for Teachers Directory (security_invoker avoids RLS bypass)
create or replace view public.public_teachers_directory
with (security_invoker = true)
as
select
  id,
  full_name,
  designation,
  department,
  qualification,
  preferred_subjects as subjects,
  preferred_classes as classes,
  photo_path
from public.teachers
where approval_status = 'approved'
  and is_public_directory = true;

-- Critical Performance & FK Indexes
create index idx_profiles_role on public.profiles(role_id);
create index idx_sections_class on public.sections(class_id);
create index idx_students_section on public.students(section_id);
create index idx_students_session on public.students(session_id);
create index idx_student_parents_parent on public.student_parents(parent_id);
create index idx_teacher_assign_teacher on public.teacher_assignments(teacher_id, session_id);
create index idx_teacher_assign_section on public.teacher_assignments(section_id, session_id);
create index idx_attendance_section_date on public.attendance_records(section_id, attendance_date);
create index idx_attendance_student_date on public.attendance_records(student_id, attendance_date desc);
create index idx_homework_section_due on public.homework(section_id, due_date desc);
create index idx_submissions_student on public.assignment_submissions(student_id);
create index idx_timetables_section on public.timetables(session_id, section_id, day_of_week);
create index idx_marks_student_exam on public.exam_marks(student_id, examination_id);
create index idx_fees_student_status on public.fee_transactions(student_id, status);
create index idx_complaints_ref on public.complaints(reference_no);
create index idx_complaints_status on public.complaints(status, created_at desc);
create index idx_tc_number on public.transfer_certificates(tc_number);
create index idx_notices_public on public.notices(is_published, is_archived, is_pinned desc, notice_date desc);
create index idx_calendar_pub_date on public.calendar_events(is_published, event_date);
create index idx_audit_actor_time on public.audit_logs(actor_id, created_at desc);
