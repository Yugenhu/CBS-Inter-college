# CBS Inter College — Stage B Backend Integration Plan (Supabase)

> **Status:** Planning Blueprint Only. **NOT connected** during Stage A frontend review.

## 1. Architecture Overview
- **Frontend:** Static HTML5 + CSS Design System + Vanilla ES6 Modules deployed on Cloudflare Workers Static Assets.
- **API / Data Layer:** Replace `assets/js/services/mock-adapter.js` with `supabase-adapter.js` implementing the exact interfaces in `assets/js/services/contracts.js`.
- **Database & Auth:** Supabase PostgreSQL (`docs/SUPABASE_SCHEMA.sql`) + Supabase Auth (email/password + OTP recovery).
- **Edge Functions / Server Layer:** Rate-limited public endpoints for TC verification (minimal non-PII response), grievance submission (generates server-side reference code), and admission enquiry logging.

## 2. Security & Privacy Rules
1. **Zero Service-Role Exposure:** Never embed `SUPABASE_SERVICE_ROLE_KEY` in frontend code, GitHub, or Cloudflare public assets.
2. **Row Level Security (RLS):** Enabled on all 27 tables in `SUPABASE_SCHEMA.sql`:
   - `admin`: full administrative access (with immutable `audit_logs` inserts).
   - `principal`: read school-wide academic, attendance, enquiry, grievance & approval views.
   - `teacher`: scoped strictly via `teacher_assignments` to assigned classes/sections/subjects.
   - `student`: read-only access to own attendance, timetable, homework, published results & own fee overview; insert own assignment submissions.
   - `parent`: read-only access strictly scoped via `student_parents` to linked wards; submit & view own complaints (never `internal_notes`).
3. **Private Storage Buckets:**
   - `private-documents` (TC PDFs, teacher qualification proofs, complaint attachments) — accessed strictly via short-lived signed URLs.
   - `public-assets` (only approved school-verified notices, circulars, and consent-cleared gallery photos).
4. **Input Validation & Rate Limiting:** Server-side schema validation (Zod / SQL CHECK constraints) + Cloudflare Rate Limiting rules on `/api/tc-verify`, `/api/complaints`, `/api/admissions`, and `/api/auth/*`.
5. **Backup & Recovery:** Enable Supabase daily automated backups / Point-in-Time Recovery (PITR) + monthly encrypted offline exports stored outside GitHub.

## 3. Cutover Checklist (After Stage A Approval)
- [ ] Create Supabase project and run `docs/SUPABASE_SCHEMA.sql` via migrations.
- [ ] Write & test RLS policies for all 5 roles with negative cross-tenant tests.
- [ ] Configure private & public storage buckets with MIME/size restrictions (max 5 MB).
- [ ] Deploy Edge Functions for public form intake & minimal TC lookup.
- [ ] Swap `mock-adapter.js` for `supabase-adapter.js` (remove Stage A preview banner and role switcher links).
- [ ] Activate real `robots.txt` rules and monitor Cloudflare Workers Observability logs & traces.
