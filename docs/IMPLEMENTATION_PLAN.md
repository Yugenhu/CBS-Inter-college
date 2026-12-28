# CBS Inter College — Implementation Plan & Route Architecture (Stage A)

## 1. Existing Codebase Audit Summary
- **Repository:** `https://github.com/Yugenhu/CBS-Inter-college` (`main` @ `344aff6`)
- **Hosting:** Cloudflare Workers Static Assets (`wrangler.jsonc`, `assets.directory = "./"`)
- **Original Stack:** 7 static HTML pages, `assets/editorial.css` (37.8 KB with cascading overrides), `assets/editorial.js` (6.6 KB), preserved `cbs-crest.png`, `campus-poster.webp/.jpg`, `campus-hero.mp4`, `student-portrait.jpg`.
- **Key Findings Fixed in Stage A:**
  1. Duplicated header/footer/mobile menu HTML across every page → replaced with shared ES module shell (`assets/js/components/shell.js`).
  2. Monolithic override-heavy stylesheet → replaced with modular tokens & layers (`tokens.css`, `base.css`, `layout.css`, `public.css`, `erp.css`).
  3. Missing PWA assets (`manifest.webmanifest`, `sw.js`, `offline.html`), SEO files (`robots.txt`, `sitemap.xml`), and `404.html`.
  4. Missing `observability` settings and `404-page` handling in `wrangler.jsonc`.
  5. Added accessible dropdown navigation groups without cluttering the header or exposing unverified `/disclosure`.

## 2. Complete 29-Module Delivery Map
| # | Module | Route | Status |
|---|---|---|---|
| 01 | Principal's Message | `/principal` | Built (awaiting school approval) |
| 02 | Management & Leadership | `/management` | Built (awaiting school profiles) |
| 03 | Teachers Directory | `/teachers` | Built (search/dept/subject + opt-in preview) |
| 04 | Notice Board | `/notices` + `/` ticker | Built (pinned, filters, archive, modal) |
| 05 | Campus Gallery | `/gallery` | Built (filters + keyboard lightbox) |
| 06 | Facilities Showcase | `/campus#facilities` | Built (verified vs pending separated) |
| 07 | Academic Calendar | `/calendar` | Built (monthly/yearly + modal + filters) |
| 08 | Fee Structure | `/fees` | Built (session selector, pending values) |
| 09 | Mandatory Public Disclosure | `/disclosure` | Built (`noindex`, excluded from primary nav) |
| 10 | Complaint & Grievance Portal | `/complaints` | Built (review step + simulated submit) |
| 11 | Online Admission Enquiry | `/admissions` | Built (preserved WhatsApp `+91 98382 80008`) |
| 12 | Transfer Certificate Verification | `/tc-verification` | Built (watermarked sample states) |
| 13 | Digital Document Centre | `/documents` | Built (search/category/status) |
| 14 | Staff Login | `/staff-login` | Built (show-pwd, validation, role previews) |
| 15 | Teacher Registration | `/teacher-registration` | Built (3-step form + pending approval) |
| 16 | Password Recovery | `/forgot-password` | Built (simulated OTP + countdown + strength) |
| 17 | Role-Based Access | 5 portals + matrix | Built (preview only; RLS in Stage B) |
| 18 | Progressive Web App | `manifest` + `sw.js` + `/offline` | Built (excludes private routes from cache) |
| 19 | Principal Dashboard | `/principal/dashboard` | Built (KPIs, SVG charts, approvals, reports) |
| 20 | Administrator Dashboard | `/admin/dashboard` | Built (16 management sections) |
| 21 | Teacher Dashboard | `/teacher/dashboard` | Built (classes, attendance, HW, marks) |
| 22 | Student Portal | `/student/dashboard` | Built (profile, attendance, TT, HW, results) |
| 23 | Parent Portal | `/parent/dashboard` | Built (linked child switcher + monitoring) |
| 24 | Digital Attendance Management | Shared ERP view | Built (P/A/L toggles, chart, CSV export) |
| 25 | Homework & Assignments | Shared ERP view | Built (create modal, submit, feedback) |
| 26 | Timetable Management | Shared ERP view | Built (weekly grid, break, conflict check) |
| 27 | Examination & Results | Shared ERP view | Built (schedule, marks entry, report preview) |
| 28 | Fee Management | Shared ERP view | Built (ledger, statuses, receipt watermark) |
| 29 | Complaint Tracking | Shared ERP + `/complaints` | Built (reference lookup, timeline, notes) |
