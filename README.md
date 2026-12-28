# Chandra Bhan Singh Inter College — Digital Transformation (Stage A)

Modular, responsive, zero-build frontend platform for **Chandra Bhan Singh Inter College (CBS Inter College)**, Itbahra, Gaur, Basti, Uttar Pradesh, hosted on **Cloudflare Workers Static Assets**.

## Stage A Scope
- **All 29 requested modules** implemented as responsive frontend pages, interactive workflows, and unified SaaS-style ERP preview portals.
- **Preserves existing school identity:** Deep Green `#123D35`, Cream `#F5F1EA`, Gold `#E5BD63`, White `#FFFFFF`, `Bricolage Grotesque` + `Instrument Serif` + `Plus Jakarta Sans` + `Noto Sans Devanagari`, official `assets/cbs-crest.png`, static hero campus photo (zero motion/zoom/parallax), session-once opening CBS logo animation, and WhatsApp enquiry contact `+91 98382 80008`.
- **Zero fabricated real claims:** All ERP tables, notices, calendar entries, marks, fees, and TC verification previews use explicitly labeled fictional sample data. No live database, credentials, or real payment processing are active in Stage A.

## Route Architecture
### Public Website & Existing URLs (Preserved)
- `/` (`index.html`) — Homepage with static campus hero & announcement ticker preview
- `/about` (`about.html`) — School history, stats & values
- `/academics` (`academics.html`) — Interactive 4-stage journey wheel & 5 programme groups
- `/campus` (`campus.html`) — Activities, Module 06 Facilities Showcase & campus video preview
- `/admissions` (`admissions.html`) — Module 11 Extended Online Admission Enquiry + WhatsApp flow
- `/contact` (`contact.html`) — Address, phone, email, Google Maps & quick links
- `/disclosure` (`disclosure.html`) — Module 09 Mandatory Public Disclosure (`noindex,follow`, excluded from primary nav)

### New Public Website Modules
- `/principal` — Module 01: Principal's Message
- `/management` — Module 02: Management & Leadership Directory
- `/teachers` — Module 03: Searchable Teachers Directory
- `/notices` — Module 04: Notice Board (pinned, important, categories, archive, modal detail)
- `/gallery` — Module 05: Campus Gallery with keyboard-accessible lightbox
- `/calendar` — Module 07: Academic Calendar (monthly/yearly views & event modal)
- `/fees` — Module 08: Fee Structure (session selector, responsive table)
- `/complaints` — Modules 10 & 29: Grievance Submission & Reference Tracking

### Digital School Services & Branded Auth
- `/tc-verification` — Module 12: Transfer Certificate Verification (watermarked sample preview)
- `/documents` — Module 13: Digital Document Centre
- `/staff-login` — Module 14: Staff & Portal Login (with Stage A Role Preview links)
- `/teacher-registration` — Module 15: Multi-step Teacher Onboarding Request
- `/forgot-password` — Module 16: Simulated Password Recovery (OTP + countdown + strength meter)
- `/offline` — Module 18: PWA Offline Fallback Page (`manifest.webmanifest` + `sw.js`)
- `/404.html` — Custom branded 404 page

### Role-Based ERP Dashboard Previews (`noindex, nofollow`)
- `/principal/dashboard` — Module 19 (+ attendance, exams, complaints, approvals, reports)
- `/admin/dashboard` — Module 20 (+ students, teachers, parents, classes, subjects, sessions, admissions, fees [28], documents, gallery, notices, complaints [29], approvals, roles, CMS, settings)
- `/teacher/dashboard` — Module 21 (+ attendance [24], homework [25], timetable [26], marks [27], announcements, profile)
- `/student/dashboard` — Module 22 (+ attendance, timetable, homework, results, fee overview, notices, downloads)
- `/parent/dashboard` — Module 23 (+ linked child switcher, attendance, homework, results, fees, notices, grievance tracking)

## Architecture
- `assets/css/` — Modular design system (`tokens.css`, `base.css`, `layout.css`, `public.css`, `erp.css`)
- `assets/js/config/` — Verified school facts (`school.js`) & route registry (`routes.js`)
- `assets/js/utils/` — Centralized validation, escaping, formatting (`validate.js`)
- `assets/js/components/` — Reusable UI primitives (`ui.js`), public shell (`shell.js`), ERP shell (`erp-shell.js`)
- `assets/js/data/` — Explicitly labeled Stage A fictional sample data (`mock-data.js`)
- `assets/js/services/` — Service contracts (`contracts.js`) & in-memory mock adapter (`mock-adapter.js`)
- `assets/js/modules/` — Shared ERP views (`erp-views.js`)
- `docs/` — Supabase SQL schema, Stage B integration plan, and missing assets checklist

## Deployment & Security Notes
- Deployed via Cloudflare Workers Static Assets (`wrangler.jsonc`).
- `.assetsignore` excludes internal docs/README while serving all pages, PWA manifest/SW, SEO files, and portal routes.
- Service worker (`sw.js`) strictly **never caches** ERP dashboard routes, auth flows, TC verification, complaints, or disclosure routes.
