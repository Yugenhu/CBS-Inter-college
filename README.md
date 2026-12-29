# Chandra Bhan Singh Inter College — Digital School Platform (V4)

Lightweight, secure, mobile-first public website and SaaS-style school administration platform for **Chandra Bhan Singh Inter College**, Itbahra, Gaur, Basti, Uttar Pradesh – 272163.

- **Production URL:** `https://cbs-inter-college.eatoniainfotech.workers.dev/`
- **Hosting:** Cloudflare Workers (Static Assets)
- **Backend:** Supabase (PostgreSQL + RLS + Auth + Storage + Edge Functions)
- **Branch (V4 Production Readiness):** `feature/cbs-v4-production-readiness`

## Key Capabilities

- **Public Website:** Home, Our School, Principal's Message, Management, Teachers Directory, Academics, Campus Life, Gallery, Notices, Academic Calendar, Fee Structure, Document Centre, Privacy Policy, Contact. *(Public Disclosure `/disclosure` stays hidden from main nav until verified docs are uploaded.)*
- **Direct Digital Services (No Account Required):** Online Admission Enquiry (`/admissions`), Admission Status Tracking (`/admissions/track`), Grievance Portal & Tracking (`/complaints`), Privacy-Safe TC Verification (`/tc-verification`).
- **Staff Gateway & Auth:** `/staff-access` (3 options only: Admin Login, Teacher Login, New Teacher Registration), real Supabase Auth password recovery (`/forgot-password`), Admin approval workflow.
- **Admin Panel (`/admin/dashboard`):** Live database metrics, Admissions & Grievances management (assign, respond, history, private notes, archive, CSV export), TC records, full Website CMS (Principal, Management, Teachers Directory, Notices + PDFs, Gallery, Documents, Calendar, Fee Structure, Settings), Teacher Approvals, Staff Accounts, Activity Log, Account Settings.
- **Language Switcher:** Working English / हिन्दी (`Noto Sans Devanagari`) toggle persisted in browser.

## Project Structure

- `/*.html`, `admin/`, `teacher/`, `admissions/` — Zero-build multi-page frontend
- `assets/css/` — Brand tokens (`#123D35`, `#F5F1EA`, `#E5BD63`), layout, public & admin styles
- `assets/js/components/` — `shell.js` (public header/footer/i18n/SW), `admin-shell.js`, `icons.js`, `ui.js`
- `assets/js/modules/admin-panel.js` — All 17 Supabase-backed Admin Panel modules
- `assets/js/services/supabase-client.js` — Public URL + publishable key only (zero secrets)
- `supabase/migrations/` — Versioned PostgreSQL migrations & RLS policies
- `supabase/functions/` — All 7 deployed Edge Functions + shared `_shared/utils.ts`
- `docs/` — V4 Audit Report, Admin Manual (EN/HI), Backup & Recovery, School Assets Checklist

## Environment & Security

- Frontend uses **only** the public Supabase Project URL and Publishable Key (`assets/js/config/supabase-config.js`).
- `SUPABASE_SERVICE_ROLE_KEY` exists **only** inside Supabase Edge Functions runtime — never in frontend code or GitHub.
- All 7 Edge Functions (`submit-admission`, `track-admission`, `submit-complaint`, `track-complaint`, `tc-verify`, `register-teacher`, `check-teacher-status`) use shared CORS, rate limiting, and anti-enumeration checks.
- Service Worker (`sw.js`, `cbs-public-shell-v4`) uses network-first for HTML & JS and strictly excludes admin/teacher/auth/tracking/API routes.

## Deployment & Rollback

1. Review & test changes on the feature branch (`feature/cbs-v4-production-readiness`).
2. Merge PR into `main` to trigger Cloudflare Workers automatic deployment.
3. Roll back instantly via Cloudflare Workers *Deployments* or `git revert` on `main`.
4. See [docs/V4_ADMIN_MANUAL_HI_EN.md](docs/V4_ADMIN_MANUAL_HI_EN.md) and [docs/BACKUP_AND_RECOVERY.md](docs/BACKUP_AND_RECOVERY.md).
