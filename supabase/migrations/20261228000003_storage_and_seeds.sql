-- =============================================================================
-- CBS Inter College — Stage B Migration 003: Storage Buckets & Safe Seeds
-- Zero student PII or fabricated staff/results/documents are seeded.
-- =============================================================================

-- Storage Buckets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-assets', 'public-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('private-documents', 'private-documents', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

-- Public assets bucket: anyone reads, only admin writes (INSERT+SELECT+UPDATE for upsert)
create policy "pub_assets_read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'public-assets');
create policy "pub_assets_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-assets' and cbs_internal.is_admin());
create policy "pub_assets_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'public-assets' and cbs_internal.is_admin())
  with check (bucket_id = 'public-assets' and cbs_internal.is_admin());
create policy "pub_assets_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'public-assets' and cbs_internal.is_admin());

-- Private documents bucket: strictly admin/principal (signed URLs generated server-side)
create policy "priv_docs_staff_read" on storage.objects for select to authenticated
  using (bucket_id = 'private-documents' and cbs_internal.is_admin_or_principal());
create policy "priv_docs_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'private-documents' and cbs_internal.is_admin());
create policy "priv_docs_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'private-documents' and cbs_internal.is_admin())
  with check (bucket_id = 'private-documents' and cbs_internal.is_admin());
create policy "priv_docs_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'private-documents' and cbs_internal.is_admin());

-- Non-PII structural seeds
insert into public.roles (code, label) values
  ('admin', 'Administrator'),
  ('principal', 'Principal'),
  ('teacher', 'Teacher'),
  ('student', 'Student'),
  ('parent', 'Parent / Guardian')
on conflict (code) do nothing;

insert into public.academic_sessions (name, starts_on, ends_on, is_current) values
  ('2026–27', '2026-04-01', '2027-03-31', true),
  ('2027–28', '2027-04-01', '2028-03-31', false)
on conflict (name) do nothing;

insert into public.classes (name, sort_order, stream) values
  ('Playway / Nursery', 1, 'General'),
  ('Class 1', 2, 'General'), ('Class 2', 3, 'General'), ('Class 3', 4, 'General'),
  ('Class 4', 5, 'General'), ('Class 5', 6, 'General'), ('Class 6', 7, 'General'),
  ('Class 7', 8, 'General'), ('Class 8', 9, 'General'), ('Class 9', 10, 'General'),
  ('Class 10', 11, 'General'),
  ('Class 11 (Science)', 12, 'Science'), ('Class 11 (Arts)', 13, 'Arts'),
  ('Class 12 (Science)', 14, 'Science'), ('Class 12 (Arts)', 15, 'Arts')
on conflict (name) do nothing;

insert into public.sections (class_id, name)
select c.id, s.sec
from public.classes c
cross join (values ('A'), ('B')) as s(sec)
on conflict (class_id, name) do nothing;

insert into public.subjects (code, name, department) values
  ('HIN', 'Hindi', 'Languages'),
  ('ENG', 'English', 'Languages'),
  ('MAT', 'Mathematics', 'Science'),
  ('SCI', 'Science', 'Science'),
  ('SSC', 'Social Science', 'Humanities'),
  ('PHY', 'Physics', 'Science'),
  ('CHE', 'Chemistry', 'Science'),
  ('BIO', 'Biology', 'Science'),
  ('HIS', 'History', 'Humanities'),
  ('GEO', 'Geography', 'Humanities'),
  ('CIV', 'Civics', 'Humanities'),
  ('CMP', 'Computer Basics', 'Technology')
on conflict (code) do nothing;

-- Confirmed facilities strictly from supplied school profile (others stay unconfirmed)
insert into public.facilities (name, description, is_confirmed, sort_order) values
  ('Classrooms', 'Classrooms supporting learners from Playway through Class XII.', true, 1),
  ('Electricity Supply', 'Campus electricity supply listed in the supplied school profile.', true, 2),
  ('Drinking Water', 'Hand-pump drinking water facility listed in the supplied school profile.', true, 3),
  ('Sanitation', 'Separate sanitation facilities for boys and girls.', true, 4),
  ('Library', 'Awaiting school confirmation and approved photographs.', false, 5),
  ('Science Laboratories', 'Awaiting school confirmation and approved photographs.', false, 6),
  ('Computer Education Lab', 'Awaiting school confirmation and approved photographs.', false, 7),
  ('Sports Facilities', 'Awaiting school confirmation and approved photographs.', false, 8);
