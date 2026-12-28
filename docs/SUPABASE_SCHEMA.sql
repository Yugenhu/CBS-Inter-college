-- =============================================================================
-- CBS Inter College — Proposed Supabase PostgreSQL Schema (Stage B Blueprint)
-- DO NOT run against production until Stage A frontend is reviewed & approved.
-- Requires Supabase Auth (auth.users) + Row Level Security (RLS) on every table.
-- =============================================================================

create extension if not exists "pgcrypto";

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
  full_name text not null,
  phone text,
  avatar_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Academic Structure
create table public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  name text unique not null, -- e.g. '2026-27'
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text unique not null, -- e.g. 'Class 10', 'Class 11 (Science)'
  sort_order int not null default 0,
  stream text check (stream in ('General', 'Science', 'Arts')) default 'General'
);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null, -- e.g. 'A', 'B'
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
  full_name text not null,
  section_id uuid references public.sections(id),
  session_id uuid references public.academic_sessions(id),
  medium text check (medium in ('English', 'Hindi')) default 'Hindi',
  status text check (status in ('active', 'transferred', 'alumni', 'inactive')) default 'active',
  created_at timestamptz not null default now()
);

create table public.parents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null,
  phone text not null,
  email text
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
  full_name text not null,
  designation text,
  department text,
  qualification text,
  approval_status text check (approval_status in ('pending', 'approved', 'rejected')) not null default 'pending',
  is_public_directory boolean not null default false,
  photo_path text,
  created_at timestamptz not null default now()
);

create table public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  section_id uuid not null references public.sections(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  session_id uuid not null references public.academic_sessions(id) on delete cascade,
  is_class_teacher boolean not null default false,
  unique (teacher_id, section_id, subject_id, session_id)
);

-- 5. Admissions
create table public.admission_applications (
  id uuid primary key default gen_random_uuid(),
  reference_no text unique not null,
  student_name text not null,
  parent_name text not null,
  parent_phone text not null,
  applying_class text not null,
  session_name text not null,
  message text,
  status text check (status in ('new', 'under_review', 'approved', 'waitlisted', 'closed')) not null default 'new',
  created_at timestamptz not null default now()
);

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

-- 7. Homework & Submissions
create table public.homework (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.sections(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  teacher_id uuid not null references public.teachers(id),
  title text not null,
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
  status text check (status in ('submitted', 'graded', 'late')) not null default 'submitted',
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
  unique (session_id, section_id, day_of_week, period_no)
);

-- 9. Examinations & Results
create table public.examinations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.academic_sessions(id),
  name text not null,
  class_id uuid not null references public.classes(id),
  exam_date date,
  status text check (status in ('draft', 'scheduled', 'published')) not null default 'draft',
  approved_by uuid references public.profiles(id)
);

create table public.exam_marks (
  id uuid primary key default gen_random_uuid(),
  examination_id uuid not null references public.examinations(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  max_marks numeric(5,2) not null,
  obtained_marks numeric(5,2) not null,
  grade text,
  entered_by uuid references public.profiles(id),
  unique (examination_id, student_id, subject_id)
);

-- 10. Fees
create table public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.academic_sessions(id),
  class_id uuid not null references public.classes(id),
  category text not null, -- Tuition, Admission, Exam, etc.
  amount numeric(10,2) not null,
  frequency text not null check (frequency in ('monthly', 'quarterly', 'annual', 'one_time'))
);

create table public.fee_transactions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  fee_structure_id uuid references public.fee_structures(id),
  amount_due numeric(10,2) not null,
  amount_paid numeric(10,2) not null default 0,
  due_date date not null,
  status text not null check (status in ('paid', 'pending', 'partial', 'overdue')),
  receipt_no text unique,
  paid_at timestamptz,
  recorded_by uuid references public.profiles(id)
);

-- 11. Complaints & Status History
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  reference_no text unique not null,
  submitted_by_profile uuid references public.profiles(id) on delete set null,
  complainant_name text not null,
  contact_phone text not null,
  contact_email text,
  category text not null,
  description text not null,
  attachment_path text,
  assigned_to uuid references public.profiles(id),
  status text not null check (status in ('received', 'under_review', 'resolved', 'closed')) default 'received',
  public_response text,
  internal_notes text, -- NEVER exposed to public/student/parent RLS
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
  issued_by uuid references public.profiles(id)
);

-- 13. Public CMS (Notices, Gallery, Documents)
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
  category text not null,
  storage_path text not null,
  has_photo_consent boolean not null default false,
  is_published boolean not null default false,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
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

-- Helpful Indexes
create index idx_attendance_date on public.attendance_records(section_id, attendance_date);
create index idx_students_section on public.students(section_id);
create index idx_notices_pub on public.notices(is_published, is_archived, notice_date desc);
create index idx_complaints_ref on public.complaints(reference_no);
create index idx_tc_number on public.transfer_certificates(tc_number);

-- Enable Row Level Security on every table (policies applied in Stage B migrations)
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.profiles enable row level security;
alter table public.academic_sessions enable row level security;
alter table public.classes enable row level security;
alter table public.sections enable row level security;
alter table public.subjects enable row level security;
alter table public.students enable row level security;
alter table public.parents enable row level security;
alter table public.student_parents enable row level security;
alter table public.teachers enable row level security;
alter table public.teacher_assignments enable row level security;
alter table public.admission_applications enable row level security;
alter table public.attendance_records enable row level security;
alter table public.homework enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.timetables enable row level security;
alter table public.examinations enable row level security;
alter table public.exam_marks enable row level security;
alter table public.fee_structures enable row level security;
alter table public.fee_transactions enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_status_history enable row level security;
alter table public.transfer_certificates enable row level security;
alter table public.notices enable row level security;
alter table public.gallery_items enable row level security;
alter table public.documents enable row level security;
alter table public.audit_logs enable row level security;
