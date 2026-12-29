/* ==========================================================================
   CBS Inter College V3 — Clean SaaS Admin / Staff Shell (Lucide Icons Only)
   Zero preview banners, zero role-switcher bypasses.
   ========================================================================== */

import { SCHOOL } from '../config/school.js';
import { icon } from './icons.js';
import { signOutAndRedirect } from '../services/supabase-client.js';
import { escapeHtml } from '../utils/validate.js';

export function mountAdminShell({ roleTitle, userLabel, avatarText, navItems, initialSection, notifications = [], onSectionChange, onLogout }) {
  document.body.classList.add('erp-body');
  const root = document.getElementById('erpRoot');

  const navHtml = navItems.map(item => {
    if (item.group) return `<div class="erp-nav-label">${escapeHtml(item.group)}</div>`;
    const badge = item.count > 0 ? `<span class="erp-nav-count">${escapeHtml(item.count)}</span>` : '';
    return `<button type="button" class="erp-nav-item ${item.id === initialSection ? 'active' : ''}" data-section="${item.id}" aria-current="${item.id === initialSection ? 'page' : 'false'}">
      <span style="display:grid;place-items:center;flex-shrink:0">${icon(item.ico, 17)}</span>
      <span>${escapeHtml(item.label)}</span>
      ${badge}
    </button>`;
  }).join('');

  const unread = notifications.filter(n => !n.is_read).length;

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
          <a href="/" style="gap:8px">${icon('globe', 15)} Public Website</a>
          <button type="button" class="erp-nav-item" id="sidebarLogoutBtn" style="padding:8px 0;min-height:38px;color:var(--cbs-gold)">
            ${icon('logout', 16)} <span>Sign Out</span>
          </button>
        </div>
      </aside>
      <div class="erp-scrim" id="erpScrim"></div>

      <div class="erp-main">
        <header class="erp-topbar">
          <div class="erp-topbar-left">
            <button type="button" class="erp-menu-btn" id="erpMenuBtn" aria-label="Toggle menu" aria-controls="erpSidebar" aria-expanded="false">${icon('menu', 20)}</button>
            <div class="erp-crumb">
              <a href="/">CBS</a><span aria-hidden="true">/</span>
              <span>${escapeHtml(roleTitle)}</span><span aria-hidden="true">/</span>
              <strong id="erpCrumbCurrent">Dashboard</strong>
            </div>
          </div>
          <div class="erp-topbar-right">
            <div class="erp-popover-wrap">
              <button type="button" class="erp-icon-btn" id="erpNotifBtn" aria-label="Notifications" aria-expanded="false">
                ${icon('bell', 18)}${unread > 0 ? '<span class="erp-dot" aria-hidden="true"></span>' : ''}
              </button>
              <div class="erp-popover" id="erpNotifPop">
                <strong style="font-size:13px">Notifications (${unread} unread)</strong>
                ${notifications.length
                  ? notifications.slice(0, 6).map(n => `<div class="erp-notif-item"><strong>${escapeHtml(n.title)}</strong><div>${escapeHtml(n.message)}</div></div>`).join('')
                  : `<div class="muted" style="font-size:13px;padding:8px 0">No notifications yet.</div>`}
              </div>
            </div>
            <div class="erp-popover-wrap">
              <button type="button" class="erp-profile-btn" id="erpProfileBtn" aria-expanded="false">
                <span class="erp-avatar">${escapeHtml(avatarText)}</span>
                <span class="erp-profile-name">${escapeHtml(userLabel)}</span>
              </button>
              <div class="erp-popover" id="erpProfilePop">
                <div style="padding:4px 6px;font-size:13px"><strong>${escapeHtml(userLabel)}</strong><div class="muted" style="font-size:12px">${escapeHtml(roleTitle)}</div></div>
                <hr class="divider" style="margin:4px 0">
                <a class="btn btn-ghost btn-compact" style="justify-content:flex-start" href="/">${icon('globe', 15)} Public Website</a>
                <button type="button" class="btn btn-ghost btn-compact" style="justify-content:flex-start;color:var(--cbs-danger)" id="menuLogoutBtn">${icon('logout', 15)} Sign Out</button>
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

  const notifBtn = root.querySelector('#erpNotifBtn');
  const notifPop = root.querySelector('#erpNotifPop');
  const profBtn = root.querySelector('#erpProfileBtn');
  const profPop = root.querySelector('#erpProfilePop');
  const closePops = () => {
    notifPop.classList.remove('open'); notifBtn.setAttribute('aria-expanded', 'false');
    profPop.classList.remove('open'); profBtn.setAttribute('aria-expanded', 'false');
  };
  notifBtn.addEventListener('click', e => { e.stopPropagation(); const o = !notifPop.classList.contains('open'); closePops(); notifPop.classList.toggle('open', o); });
  profBtn.addEventListener('click', e => { e.stopPropagation(); const o = !profPop.classList.contains('open'); closePops(); profPop.classList.toggle('open', o); });
  document.addEventListener('click', e => { if (!e.target.closest('.erp-popover-wrap')) closePops(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePops(); setSidebar(false); } });

  const doLogout = () => (onLogout ? onLogout() : signOutAndRedirect('/staff-access'));
  root.querySelector('#sidebarLogoutBtn').addEventListener('click', doLogout);
  root.querySelector('#menuLogoutBtn').addEventListener('click', doLogout);

  const navigate = (sectionId) => {
    const item = navItems.find(i => i.id === sectionId);
    if (!item) return;
    root.querySelectorAll('.erp-nav-item[data-section]').forEach(btn => {
      const active = btn.dataset.section === sectionId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });
    crumbCurrent.textContent = item.label;
    setSidebar(false);
    history.replaceState(null, '', `#${sectionId}`);
    onSectionChange(sectionId, content, navigate);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  root.querySelectorAll('.erp-nav-item[data-section]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.section));
  });

  const hashId = location.hash.slice(1);
  navigate(navItems.some(i => i.id === hashId) ? hashId : initialSection);
  return { navigate, content };
}
