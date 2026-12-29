/* ==========================================================================
   CBS Inter College V4 — Shared Public Shell
   Includes English/Hindi switcher, clean navigation, and live footer sync.
   ========================================================================== */

import { SCHOOL } from '../config/school.js';
import { NAV_GROUPS } from '../config/routes.js';
import { getLang, setLang, t, applyTranslations } from '../i18n/translations.js';
import { getPublicSchoolSettings } from '../services/supabase-client.js';

const CHEVRON_SVG = `<svg class="nav-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>`;

const LABEL_KEY = {
  'about': 'nav.about',
  'academics': 'nav.academics',
  'services': 'nav.services',
  'staff': 'nav.staff',
  '/about': 'nav.school',
  '/principal': 'nav.principal',
  '/management': 'nav.management',
  '/teachers': 'nav.teachers',
  '/campus': 'nav.campus',
  '/gallery': 'nav.gallery',
  '/academics': 'nav.programmes',
  '/notices': 'nav.notices',
  '/calendar': 'nav.calendar',
  '/fees': 'nav.fees',
  '/documents': 'nav.documents',
  '/admissions': 'nav.admissions',
  '/admissions/track': 'nav.admissionsTrack',
  '/tc-verification': 'nav.tc',
  '/complaints': 'nav.complaints',
  '/contact': 'nav.contact',
  '/staff-access': 'nav.staffGateway',
  '/admin/login': 'nav.adminLogin',
  '/teacher/login': 'nav.teacherLogin',
  '/teacher-registration': 'nav.teacherReg'
};

export function initPublicShell(activePage = document.body.dataset.page || 'home') {
  document.documentElement.classList.add('js');
  initIntroSplash();
  renderHeader(activePage);
  renderFooter();
  applyTranslations(getLang());
  initFaqAccordions();
  registerServiceWorker();
  syncLiveFooterSettings();
}

function initIntroSplash() {
  const splash = document.querySelector('.site-intro');
  if (!splash) return;
  if (document.documentElement.classList.contains('show-cbs-intro')) {
    const finish = () => {
      document.documentElement.classList.remove('show-cbs-intro');
      splash.hidden = true;
    };
    splash.addEventListener('animationend', e => { if (e.target === splash) finish(); });
    window.setTimeout(finish, 1100);
  }
}

function renderHeader(activePage) {
  let header = document.querySelector('.site-header');
  if (!header) {
    header = document.createElement('header');
    header.className = 'site-header';
    document.body.prepend(header);
  }

  const desktopDrops = NAV_GROUPS.map(group => {
    const hasCurrent = group.items.some(i => i.page === activePage);
    const itemsHtml = group.items.map(item => {
      if (item.separator) return `<div class="nav-drop-sep" role="separator"></div>`;
      const currentAttr = item.page === activePage ? ' aria-current="page"' : '';
      const k = LABEL_KEY[item.href] || '';
      return `<a href="${item.href}" role="menuitem"${currentAttr}><span${k ? ` data-i18n="${k}"` : ''}>${item.label}</span></a>`;
    }).join('');
    const gk = LABEL_KEY[group.id] || '';
    return `
      <div class="nav-drop ${hasCurrent ? 'has-current' : ''}" data-drop="${group.id}" data-open="false">
        <button type="button" class="nav-drop-btn" aria-expanded="false" aria-haspopup="menu" aria-controls="drop-${group.id}">
          <span${gk ? ` data-i18n="${gk}"` : ''}>${group.label}</span> ${CHEVRON_SVG}
        </button>
        <div class="nav-drop-menu ${group.alignRight ? 'align-right' : ''}" id="drop-${group.id}" role="menu">
          ${itemsHtml}
        </div>
      </div>
    `;
  }).join('');

  const lang = getLang();
  header.innerHTML = `
    <a href="/" class="brand" aria-label="${SCHOOL.shortName} home">
      <img class="crest school-crest" src="${SCHOOL.crestPath}" width="46" height="46" alt="" decoding="async">
      <span class="brandname">Chandra Bhan Singh<br>Inter College<small>${SCHOOL.locationShort}</small></span>
    </a>
    <nav class="desktop-nav" aria-label="Main navigation">
      <a class="nav-link" href="/"${activePage === 'home' ? ' aria-current="page"' : ''} data-i18n="nav.home">Home</a>
      ${desktopDrops}
    </nav>
    <div class="header-actions">
      <button type="button" class="btn btn-outline btn-compact" data-i18n-btn id="langToggleBtn" style="min-height:40px;padding:6px 12px;font-size:13px;border-color:var(--cbs-line-strong)" aria-label="${t('lang.aria', lang)}">${t('lang.toggle', lang)}</button>
      <a class="btn nav-cta" href="/admissions"${activePage === 'admissions' ? ' aria-current="page"' : ''}><span data-i18n="nav.cta">Admissions</span> <span class="arrow" aria-hidden="true">→</span></a>
      <button type="button" class="menu-toggle" id="menuToggle" aria-controls="mobileMenu" aria-label="Open navigation menu" aria-expanded="false"><span></span><span></span></button>
    </div>
  `;

  header.querySelector('#langToggleBtn').addEventListener('click', () => {
    setLang(getLang() === 'en' ? 'hi' : 'en');
  });

  let mobileMenu = document.getElementById('mobileMenu');
  if (!mobileMenu) {
    mobileMenu = document.createElement('nav');
    mobileMenu.id = 'mobileMenu';
    mobileMenu.className = 'mobile-menu';
    mobileMenu.setAttribute('aria-label', 'Mobile navigation');
    header.after(mobileMenu);
  }
  mobileMenu.inert = true;

  const mobileGroupsHtml = NAV_GROUPS.map(group => {
    const gk = LABEL_KEY[group.id] || '';
    const links = group.items.filter(i => i.href).map(item => {
      const cur = item.page === activePage ? ' aria-current="page"' : '';
      const k = LABEL_KEY[item.href] || '';
      return `<a href="${item.href}"${cur}><span${k ? ` data-i18n="${k}"` : ''}>${item.label}</span><span aria-hidden="true">→</span></a>`;
    }).join('');
    return `<div class="mobile-nav-group"><h2${gk ? ` data-i18n="${gk}"` : ''}>${group.label}</h2>${links}</div>`;
  }).join('');

  mobileMenu.innerHTML = `
    <div class="menu-inner">
      <div class="mobile-nav-groups">
        <div class="mobile-nav-group">
          <h2>Start</h2>
          <a href="/"${activePage === 'home' ? ' aria-current="page"' : ''}><span data-i18n="nav.home">Home</span><span aria-hidden="true">→</span></a>
          <a href="/admissions"${activePage === 'admissions' ? ' aria-current="page"' : ''}><span data-i18n="nav.admissions">Online Admission Enquiry</span><span aria-hidden="true">→</span></a>
        </div>
        ${mobileGroupsHtml}
      </div>
      <div class="mobile-nav-footer">
        <p style="margin:0">${SCHOOL.name}<br><span id="mobileFootAddr">${SCHOOL.fullAddress}</span></p>
        <a href="${SCHOOL.phoneHref}" id="mobileFootPhone">${SCHOOL.phoneDisplay} ↗</a>
      </div>
    </div>
  `;

  bindHeaderInteractions(header, mobileMenu);
}

function bindHeaderInteractions(header, mobileMenu) {
  const drops = [...header.querySelectorAll('.nav-drop')];
  const closeAllDrops = (except = null) => {
    drops.forEach(d => {
      if (d !== except) {
        d.dataset.open = 'false';
        d.querySelector('.nav-drop-btn').setAttribute('aria-expanded', 'false');
      }
    });
  };
  drops.forEach(drop => {
    const btn = drop.querySelector('.nav-drop-btn');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = drop.dataset.open !== 'true';
      closeAllDrops(drop);
      drop.dataset.open = String(willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    });
    drop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeAllDrops(); btn.focus(); }
    });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav-drop')) closeAllDrops(); });

  const toggle = header.querySelector('#menuToggle');
  const desktopMq = matchMedia('(min-width: 1080px)');
  const setMenu = (open, restore = true) => {
    mobileMenu.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    mobileMenu.inert = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    document.querySelectorAll('main, footer').forEach(el => { el.inert = open; });
    if (open) { closeAllDrops(); mobileMenu.querySelector('a')?.focus({ preventScroll: true }); }
    else if (restore) toggle.focus({ preventScroll: true });
  };
  toggle.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
  desktopMq.addEventListener('change', e => { if (e.matches && mobileMenu.classList.contains('open')) setMenu(false, false); });
  mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false, false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && mobileMenu.classList.contains('open')) setMenu(false); });
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 16);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function renderFooter() {
  let footer = document.querySelector('#site-footer');
  if (!footer) {
    footer = document.createElement('footer');
    footer.className = 'footer';
    footer.id = 'site-footer';
    document.body.appendChild(footer);
  }
  footer.innerHTML = `
    <div class="wrap">
      <div class="footer-grid">
        <div>
          <a href="/" class="brand">
            <img class="crest school-crest" src="${SCHOOL.crestPath}" width="52" height="52" alt="" decoding="async">
            <span class="brandname">Chandra Bhan Singh<br>Inter College<small>${SCHOOL.tagline}</small></span>
          </a>
          <p style="max-width:340px;margin-top:18px" id="footAddr">${SCHOOL.fullAddress}.</p>
          <p class="footer-note">Illustrative visuals remain clearly marked pending final school-approved photographs.</p>
        </div>
        <div>
          <h2 data-i18n="footer.explore">Explore</h2>
          <div class="links">
            <a href="/about" data-i18n="nav.school">Our School</a>
            <a href="/principal" data-i18n="nav.principal">Principal's Message</a>
            <a href="/academics" data-i18n="nav.programmes">Academic Programmes</a>
            <a href="/campus" data-i18n="nav.campus">Campus Life</a>
            <a href="/gallery" data-i18n="nav.gallery">Photo Gallery</a>
          </div>
        </div>
        <div>
          <h2 data-i18n="footer.services">School Services</h2>
          <div class="links">
            <a href="/admissions" data-i18n="nav.admissions">Online Admission Enquiry</a>
            <a href="/admissions/track" data-i18n="nav.admissionsTrack">Track Admission Enquiry</a>
            <a href="/notices" data-i18n="nav.notices">Notice Board</a>
            <a href="/calendar" data-i18n="nav.calendar">Academic Calendar</a>
            <a href="/documents" data-i18n="nav.documents">Document Centre</a>
            <a href="/tc-verification" data-i18n="nav.tc">TC Verification</a>
            <a href="/complaints" data-i18n="nav.complaints">Grievance Portal</a>
          </div>
        </div>
        <div>
          <h2 data-i18n="footer.contact">Contact &amp; Staff</h2>
          <div class="links">
            <a href="${SCHOOL.phoneHref}" id="footPhone">${SCHOOL.phoneDisplay}</a>
            <a href="${SCHOOL.emailHref}" id="footEmail">${SCHOOL.email}</a>
            <a href="${SCHOOL.mapsUrl}" target="_blank" rel="noopener">Google Maps Directions ↗</a>
            <a href="/privacy" data-i18n="footer.privacy">Privacy Policy</a>
            <a href="/staff-access" data-i18n="nav.staff">Staff Access</a>
          </div>
          <p style="margin:8px 0 0;font-size:13px">UDISE (Grades 9–12): <strong>${SCHOOL.udise}</strong></p>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 ${SCHOOL.name}</span>
        <span>${SCHOOL.tagline}</span>
      </div>
    </div>
  `;
}

async function syncLiveFooterSettings() {
  try {
    const s = await getPublicSchoolSettings();
    if (!s) return;
    if (s.address) {
      const a = document.getElementById('footAddr'); if (a) a.textContent = s.address;
      const ma = document.getElementById('mobileFootAddr'); if (ma) ma.textContent = s.address;
    }
    if (s.phone) {
      const digits = s.phone.replace(/[^0-9+]/g, '');
      const fp = document.getElementById('footPhone');
      if (fp) { fp.textContent = s.phone; fp.href = `tel:${digits}`; }
      const mp = document.getElementById('mobileFootPhone');
      if (mp) { mp.textContent = `${s.phone} ↗`; mp.href = `tel:${digits}`; }
    }
    if (s.email) {
      const fe = document.getElementById('footEmail');
      if (fe) { fe.textContent = s.email; fe.href = `mailto:${s.email}`; }
    }
  } catch { /* fallback to verified static SCHOOL constants */ }
}

function initFaqAccordions() {
  const buttons = document.querySelectorAll('.faq button');
  if (!buttons.length) return;
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const open = btn.parentElement.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.body.classList.add('faq-ready');
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  navigator.serviceWorker.register('/sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      if (!nw) return;
      nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          const bar = document.createElement('div');
          bar.className = 'pwa-bar';
          bar.setAttribute('role', 'status');
          bar.innerHTML = `<span>A newer version of the website is ready.</span><button type="button" class="btn btn-gold btn-compact" id="pwaReloadBtn">Refresh</button>`;
          document.body.appendChild(bar);
          bar.querySelector('#pwaReloadBtn').addEventListener('click', () => {
            nw.postMessage({ type: 'SKIP_WAITING' });
            location.reload();
          });
        }
      });
    });
  }).catch(() => {});
}
