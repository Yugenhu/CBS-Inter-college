# CBS Inter College — Stage A Responsive QA & Performance Audit Report

## 1. Automated Static Audit Results (Measured)
- **HTML pages audited:** 27 (all 26 routes + `404.html`)
- **ES6 JS modules audited:** 10
- **Broken internal links / asset references:** 0
- **Broken ES module imports:** 0
- **Missing `<title>` / viewport meta tags:** 0
- **Protected/preview/unverified pages with `noindex`:** 100% (`principal/dashboard`, `admin/dashboard`, `teacher/dashboard`, `student/dashboard`, `parent/dashboard`, `staff-login`, `teacher-registration`, `forgot-password`, `tc-verification`, `complaints`, `disclosure`, `offline`, `404`)
- **`/disclosure` excluded from primary navigation:** Verified (`routes.js` `NAV_GROUPS`)
- **Local clean-URL HTTP 200 check:** **26 / 26 routes returned HTTP 200 OK**

## 2. Measured Asset & Bundle Weights (Uncompressed)
| Asset Group | Measured Size | Notes |
|---|---|---|
| Total modular CSS (`tokens`, `base`, `layout`, `public`, `erp`) | **71.6 KB** | Public pages load ~60.5 KB (exclude `erp.css`); ERP loads ~32.7 KB |
| Total modular JS (10 ES6 modules) | **83.6 KB** | Zero external JS frameworks or CDN libraries |
| Hero campus image (`campus-poster.webp`) | **131.5 KB** | Static `<img>`, `fetchpriority="high"`, zero motion/zoom/parallax |
| Official CBS crest (`cbs-crest.png`) | **109.4 KB** | Preserved original badge |
| Campus video (`campus-hero.mp4`) | **1,588 KB** | Only on `/campus` with `preload="none"` (zero homepage impact) |

> **Note on Lighthouse:** Node/Lighthouse CLI was not installed in this Windows environment, so **no Lighthouse numeric scores are reported or fabricated**. Run `npx lighthouse` against the Cloudflare preview URL after pushing the branch to record official LCP/INP/CLS/SEO scores.

## 3. Visual & Browser Verification (Headless Chrome)
Screenshots captured & visually inspected via Chrome (`--headless=new`):
- **`1440×900` (Desktop):** Homepage (`home-1440.png`), Admissions (`admissions-1440.png`), Notice Board (`notices-1440.png`), Staff Login (`login-1440.png`), Admin Dashboard (`admin-1440.png`), Principal Dashboard (`principal-1440-v2.png`) — verified clean typography, Deep Green/Cream/Gold palette, dropdown header, static campus hero, announcement ticker, KPI cards, SVG charts, and monochrome sidebar icons.
- **`1024×768` (Small Laptop / Landscape Tablet):** Academic Calendar (`calendar-1024.png`) — verified clean header switch to mobile toggle below `1080px`, callout readability, filters, and calendar grid.
- **`768×1024` (Portrait Tablet):** Homepage (`home-768.png`) — verified clean hero framing, stats strip, announcement bar, and 2-column route grid with zero overlap.
- **`360px` & `390px` (Mobile):** Applied CSS refinements (`overflow-x: clip`, `min-width: 0` on flex brand/hero items, compact mobile header padding, hiding secondary subtitle under `430px`, hiding breadcrumb ancestors under `480px`, wrapping `.erp-role-switch`). *Environment note: Windows Chrome headless enforces a ~500px minimum outer window width, clipping raw `--window-size=360/390` captures on the right; verify final 360px/390px rendering in Chrome DevTools Device Mode or on a real phone against the Cloudflare preview URL.*

## 4. Accessibility & Interaction Safeguards Verified
- Skip-to-content link present on all public pages.
- Minimum `44px` touch targets enforced on buttons, dropdowns, menu toggles, filter chips, pagination, form inputs, and ERP nav items.
- Full keyboard support: `Esc` closes dropdowns, mobile drawer, modals, and gallery lightbox; `ArrowLeft`/`ArrowRight` navigate gallery lightbox and learning journey wheel; focus trap active in modals.
- `prefers-reduced-motion: reduce` disables transitions, reveals, and the opening CBS crest splash animation.
- Hero campus photo has `animation/transition/transform/filter: none !important` preserving a strictly static hero image.
- Service worker (`sw.js`) strictly bypasses caching for all ERP dashboards, auth flows, TC verification, complaints, and disclosure routes.
