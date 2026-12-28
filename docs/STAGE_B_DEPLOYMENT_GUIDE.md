# Stage B Backend Activation Guide (Supabase) — English & Hindi

All Stage B backend code is now built inside this repository without touching any existing unrelated Supabase projects.

## What's Already Built
1. **Migrations (`supabase/migrations/`):**
   - `20261228000001_initial_schema.sql` — All 29-module relational tables, `cbs_internal` non-exposed helper schema, `updated_at` triggers, FK indexes, safe `public_teachers_directory` view (`security_invoker = true`).
   - `20261228000002_rls_policies.sql` — Strict Row Level Security policies on every table (no deprecated `auth.role()`, no `user_metadata` claims, explicit `TO authenticated` / `TO anon`, `USING` + `WITH CHECK` on `UPDATE`, `complaint_internal_notes` isolated strictly to admin/principal).
   - `20261228000003_storage_and_seeds.sql` — `public-assets` & `private-documents` buckets (5 MB cap, upsert policies) + non-PII structural seeds (`roles`, `academic_sessions`, `classes`, `sections`, `subjects`, confirmed `facilities`).
2. **Edge Functions (`supabase/functions/`):**
   - `tc-verify` — Rate-limited minimal TC verification lookup.
   - `submit-complaint` — Rate-limited grievance intake with server-generated reference code.
   - `track-complaint` — Reference + phone-verified status tracker (never exposes `internal_notes`).
   - `submit-admission` — Rate-limited admission enquiry logger.
3. **Frontend Live Adapter:**
   - `assets/js/config/supabase-config.js` (publishable key ONLY — zero service-role keys!).
   - `assets/js/services/supabase-adapter.js` (drop-in Supabase implementation).
   - `assets/js/services/index.js` (automatic mock ↔ live switch).

## How to Go Live (Hindi Summary)
1. Supabase dashboard में नया project `cbs-inter-college` बनाएँ (existing `Vetwell` / `Medical Clients` projects को अलग रखें)।
2. CLI से migrations चलाएँ:
   ```bash
   supabase link --project-ref <NEW_PROJECT_REF>
   supabase db push
   ```
3. चारों Edge Functions deploy करें:
   ```bash
   supabase functions deploy tc-verify submit-complaint track-complaint submit-admission
   ```
4. [assets/js/config/supabase-config.js](file:///D:/CBS-Inter-college/assets/js/config/supabase-config.js) में सिर्फ **Project URL** और **Publishable (anon) Key** डालें (**service_role key कभी नहीं!**)।
5. Admin account Supabase Auth में बनाकर `public.profiles` में `role_id = admin` से जोड़ें।
6. Stage A preview banner हटाएँ और असली स्कूल डेटा/PDFs (`docs/MISSING_ASSETS_AND_VERIFICATION.md`) अपलोड करें।
