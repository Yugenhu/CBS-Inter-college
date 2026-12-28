/* ==========================================================================
   CBS Inter College — Unified ERP Dashboard Shell (Stage A Preview)
   Provides sidebar, mobile drawer, topbar, breadcrumbs, notifications,
   profile menu, and persistent Stage A simulation/role-preview banner.
   ========================================================================== */

import { SCHOOL } from '../config/school.js';
import { PORTAL_LINKS } from '../config/routes.js';
import { escapeHtml } from '../utils/validate.js';

export function mountErpShell({ role, roleTitle, userLabel, avatarText, navItems, initialSection, onSectionChange }) {
  document.body.classList.add('erp-body');

  const root = document.getElementById('erpRoot');
  const roleSwitchLinks = PORTAL_LINKS.map(p =>
    `<a href="${p.href}" class="${p.role === role ? 'current' : ''}">${p.label}</a>`
  ).join('');

  const navHtml = navItems.map(item => {
    if (item.group) return `<div class="erp-nav-label">${escapeHtml(item.group)}</div>`;
    const badge = item.count != null ? `<span class="erp-nav-count">${escapeHtml(item.count)}</span>` : '';
    return `<button type="button" class="erp-nav-item ${item.id === initialSection ? 'active' : ''}" data-section="${item.id}" aria-current="${item.id === initialSection ? 'page' : 'false'}">
      <span class="erp-nav-ico" aria-hidden="true">${item.icon}</span>
      <span>${escapeHtml(item.label)}</span>
      ${badge}
    </button>`;
  }).join('');

  root.innerHTML = `
    <div class="erp-shell">
      <aside class="erp-sidebar" id="erpSidebar" aria-label="${escapeHtml(roleTitle)} navigation">
        <div class="erp-sidebar-brand">
          <img src="${SCHOOL.crestPath}" alt="CBS crest" width="38" height="38">
          <div>
            <strong>CBS Inter College</strong>
            <span>${escapeHtml(roleTitle)}</span>
          </div>
        </div>
        <nav class="erp-nav" id="erpNav">${navHtml}</nav>
        <div class="erp-sidebar-foot">
          <div>Mode: <strong style="color:#fff">Stage A UI Preview</strong></div>
          <a href="/">← Back to Public Website</a>
          <a href="/staff-login">Sign Out / Login Screen</a>
        </div>
      </aside>
      <div class="erp-scrim" id="erpScrim"></div>

      <div class="erp-main">
        <div class="erp-preview-banner" role="note">
          <span><strong>Stage A Frontend Preview:</strong> All figures &amp; records below are clearly marked fictional sample data. Real authentication &amp; RLS enforcement start in Stage B.</span>
          <div class="erp-role-switch" aria-label="Switch Stage A role preview">
            <span style="font-size:11px;font-weight:750;text-transform:uppercase">Preview role:</span>
            ${roleSwitchLinks}
          </div>
        </div>

        <header class="erp-topbar">
          <div class="erp-topbar-left">
            <button type="button" class="erp-menu-btn" id="erpMenuBtn" aria-label="Toggle dashboard menu" aria-controls="erpSidebar" aria-expanded="false">☰</button>
            <div class="erp-crumb" id="erpCrumb">
              <a href="/">CBS</a><span aria-hidden="true">/</span>
              <span>${escapeHtml(roleTitle)}</span><span aria-hidden="true">/</span>
              <strong id="erpCrumbCurrent">Overview</strong>
            </div>
          </div>

          <div class="erp-topbar-right">
            <div class="erp-popover-wrap">
              <button type="button" class="erp-icon-btn" id="erpNotifBtn" aria-label="Notifications" aria-expanded="false" aria-controls="erpNotifPop">
                🔔<span class="erp-dot" aria-hidden="true"></span>
              </button>
              <div class="erp-popover" id="erpNotifPop" role="region" aria-label="Recent preview notifications">
                <strong style="font-size:13px">Notifications (Sample Preview)</strong>
                <div class="erp-notif-item">Two fictional teacher onboarding drafts await review.<time>Sample · Today</time></div>
                <div class="erp-notif-item">Stage A preview banner active — no live database connected.<time>System Notice</time></div>
              </div>
            </div>

            <div class="erp-popover-wrap">
              <button type="button" class="erp-profile-btn" id="erpProfileBtn" aria-expanded="false" aria-controls="erpProfilePop">
                <span class="erp-avatar" aria-hidden="true">${escapeHtml(avatarText)}</span>
                <span class="erp-profile-name">${escapeHtml(userLabel)}</span>
              </button>
              <div class="erp-popover" id="erpProfilePop" role="menu">
                <div style="padding:4px 6px;font-size:13px">
                  <strong>${escapeHtml(userLabel)}</strong>
                  <div style="color:var(--cbs-muted);font-size:12px">${escapeHtml(roleTitle)} · Fictional Preview</div>
                </div>
                <hr class="divider" style="margin:4px 0">
                <a class="btn btn-ghost btn-compact" style="justify-content:flex-start" href="/">Public Website</a>
                <a class="btn btn-ghost btn-compact" style="justify-content:flex-start" href="/staff-login">Login Screen</a>
              </div>
            </div>
          </div>
        </header>

        <main class="erp-content" id="erpContent" tabindex="-1"></main>
      </div>
    </div>
  `;

  const sidebar = root.querySelector('#erpSidebar');
  const scrim = root.querySelector('#erpScrim');
  const menuBtn = root.querySelector('#erpMenuBtn');
  const content = root.querySelector('#erpContent');
  const crumbCurrent = root.querySelector('#erpCrumbCurrent');

  const setSidebar = (open) => {
    sidebar.classList.toggle('open', open);
    scrim.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  };

  menuBtn.addEventListener('click', () => setSidebar(!sidebar.classList.contains('open')));
  scrim.addEventListener('click', () => setSidebar(false));

  // Popovers
  const notifBtn = root.querySelector('#erpNotifBtn');
  const notifPop = root.querySelector('#erpNotifPop');
  const profBtn = root.querySelector('#erpProfileBtn');
  const profPop = root.querySelector('#erpProfilePop');

  const closePops = () => {
    notifPop.classList.remove('open'); notifBtn.setAttribute('aria-expanded', 'false');
    profPop.classList.remove('open'); profBtn.setAttribute('aria-expanded', 'false');
  };

  notifBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const o = !notifPop.classList.contains('open');
    closePops();
    notifPop.classList.toggle('open', o);
    notifBtn.setAttribute('aria-expanded', String(o));
  });

  profBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const o = !profPop.classList.contains('open');
    closePops();
    profPop.classList.toggle('open', o);
    profBtn.setAttribute('aria-expanded', String(o));
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.erp-popover-wrap')) closePops();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closePops(); setSidebar(false); }
  });

  const navigate = (sectionId) => {
    const item = navItems.find(i => i.id === sectionId);
    if (!item) return;
    root.querySelectorAll('.erp-nav-item').forEach(btn => {
      const active = btn.dataset.section === sectionId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });
    crumbCurrent.textContent = item.label;
    setSidebar(false);
    history.replaceState(null, '', `#${sectionId}`);
    onSectionChange(sectionId, content);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  root.querySelectorAll('.erp-nav-item').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.section));
  });

  const hashId = location.hash.slice(1);
  const startId = navItems.some(i => i.id === hashId) ? hashId : initialSection;
  navigate(startId);

  return { navigate, content };
}
