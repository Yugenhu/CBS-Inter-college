/* ==========================================================================
   CBS Inter College — Reusable UI Components (Modals, Toasts, Charts, Tables)
   ========================================================================== */

import { escapeHtml } from '../utils/validate.js';

let toastContainer = null;

function ensureToastStack() {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-stack';
    toastContainer.setAttribute('aria-live', 'polite');
    toastContainer.setAttribute('aria-atomic', 'false');
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

export function showToast(message, type = 'info', duration = 4200) {
  const stack = ensureToastStack();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<span>${escapeHtml(message)}</span><button type="button" aria-label="Dismiss notification">&times;</button>`;
  const close = () => { toast.remove(); };
  toast.querySelector('button').addEventListener('click', close);
  stack.appendChild(toast);
  if (duration > 0) setTimeout(close, duration);
}

let activeModalCleanup = null;

export function openModal({ title, bodyHtml, footerHtml = '', size = '', onMount = null }) {
  closeModal();
  const prevFocus = document.activeElement;
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-dialog ${size === 'lg' ? 'modal-lg' : ''}" role="dialog" aria-modal="true" aria-labelledby="cbsModalTitle">
      <div class="modal-head">
        <h2 id="cbsModalTitle">${escapeHtml(title)}</h2>
        <button type="button" class="modal-close" aria-label="Close dialog">&times;</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-foot">${footerHtml}</div>` : ''}
    </div>
  `;
  document.body.appendChild(backdrop);
  document.body.style.overflow = 'hidden';

  const closeBtn = backdrop.querySelector('.modal-close');
  closeBtn.focus();

  const onKey = (e) => {
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key === 'Tab') {
      const focusables = [...backdrop.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')];
      if (!focusables.length) return;
      if (e.shiftKey && document.activeElement === focusables[0]) { e.preventDefault(); focusables.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === focusables.at(-1)) { e.preventDefault(); focusables[0].focus(); }
    }
  };

  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
  closeBtn.addEventListener('click', closeModal);
  backdrop.querySelectorAll('[data-modal-close]').forEach(btn => btn.addEventListener('click', closeModal));
  document.addEventListener('keydown', onKey);

  activeModalCleanup = () => {
    document.removeEventListener('keydown', onKey);
    document.body.style.overflow = '';
    backdrop.remove();
    if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
    activeModalCleanup = null;
  };

  if (typeof onMount === 'function') onMount(backdrop, closeModal);
  return backdrop;
}

export function closeModal() {
  if (activeModalCleanup) activeModalCleanup();
}

export function confirmDialog({ title = 'Please confirm', message, confirmLabel = 'Confirm', danger = false }) {
  return new Promise(resolve => {
    let decided = false;
    openModal({
      title,
      bodyHtml: `<p style="margin:0">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-outline" data-modal-close>Cancel</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="cbsConfirmYes">${escapeHtml(confirmLabel)}</button>
      `,
      onMount(el, close) {
        el.querySelector('#cbsConfirmYes').addEventListener('click', () => {
          decided = true;
          close();
          resolve(true);
        });
        el.addEventListener('click', (e) => { if (e.target === el && !decided) resolve(false); });
        el.querySelector('.modal-close').addEventListener('click', () => { if (!decided) resolve(false); });
        el.querySelector('[data-modal-close]').addEventListener('click', () => { if (!decided) resolve(false); });
      }
    });
  });
}

export function renderEmptyState({ icon = '○', title, message, actionHtml = '' }) {
  return `
    <div class="empty-state">
      <div class="empty-state-ico" aria-hidden="true">${escapeHtml(icon)}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(message)}</p>
      ${actionHtml}
    </div>
  `;
}

export function renderSkeletonCards(count = 3) {
  return `<div class="grid-${Math.min(count, 3)}">${Array.from({ length: count }).map(() => `
    <div class="card" aria-hidden="true">
      <div class="skeleton skel-title"></div>
      <div class="skeleton skel-line"></div>
      <div class="skeleton skel-line" style="width:78%"></div>
      <div class="skeleton skel-line" style="width:45%"></div>
    </div>
  `).join('')}</div>`;
}

export function renderBarChart({ data, height = 210, barColor = '#123D35', accentColor = '#E5BD63', unit = '', ariaLabel = 'Bar chart' }) {
  const max = Math.max(...data.map(d => d.value), 1);
  const w = Math.max(460, data.length * 64);
  const padL = 38, padR = 16, padT = 18, padB = 38;
  const chartW = w - padL - padR;
  const chartH = height - padT - padB;
  const slot = chartW / data.length;
  const barW = Math.min(38, slot * 0.62);

  const gridLines = [0, 0.5, 1].map(f => {
    const y = padT + chartH - f * chartH;
    const val = Math.round(max * f);
    return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(18,61,53,0.12)" stroke-dasharray="${f === 0 ? '' : '3 3'}"/>
            <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#4D6157">${val}${escapeHtml(unit)}</text>`;
  }).join('');

  const bars = data.map((d, i) => {
    const bh = Math.max(2, (d.value / max) * chartH);
    const x = padL + i * slot + (slot - barW) / 2;
    const y = padT + chartH - bh;
    const fill = d.highlight ? accentColor : barColor;
    return `<g>
      <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${fill}">
        <title>${escapeHtml(d.label)}: ${d.value}${escapeHtml(unit)}</title>
      </rect>
      <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#123D35">${d.value}${escapeHtml(unit)}</text>
      <text x="${(x + barW / 2).toFixed(1)}" y="${height - 14}" text-anchor="middle" font-size="11" fill="#4D6157">${escapeHtml(d.label)}</text>
    </g>`;
  }).join('');

  return `<svg viewBox="0 0 ${w} ${height}" width="100%" style="max-height:${height}px;min-width:340px" role="img" aria-label="${escapeHtml(ariaLabel)}">${gridLines}${bars}</svg>`;
}

export function renderDonutChart({ segments, size = 172, centerLabel = '', centerSub = '', ariaLabel = 'Distribution chart' }) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 64, cx = size / 2, cy = size / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const arcs = segments.map(seg => {
    const len = (seg.value / total) * circ;
    const html = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="18"
      stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}"
      stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})">
      <title>${escapeHtml(seg.label)}: ${seg.value}</title>
    </circle>`;
    offset += len;
    return html;
  }).join('');

  const legend = segments.map(seg => `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px">
      <span style="display:inline-flex;align-items:center;gap:8px"><i style="width:10px;height:10px;border-radius:3px;background:${seg.color};display:inline-block"></i>${escapeHtml(seg.label)}</span>
      <strong>${seg.value}</strong>
    </div>
  `).join('');

  return `
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:20px;justify-content:center">
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${escapeHtml(ariaLabel)}">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EBE4D8" stroke-width="18"/>
        ${arcs}
        <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="22" font-weight="800" fill="#123D35">${escapeHtml(centerLabel)}</text>
        <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" fill="#4D6157">${escapeHtml(centerSub)}</text>
      </svg>
      <div style="display:grid;gap:8px;min-width:160px;flex:1">${legend}</div>
    </div>
  `;
}

export function exportCsv(filename, headers, rows) {
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function renderPagination({ total, page, pageSize, onPageChangeAttr = 'data-page-num' }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  const btns = [];
  btns.push(`<button type="button" ${onPageChangeAttr}="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Previous page">‹</button>`);
  for (let i = 1; i <= totalPages; i++) {
    if (totalPages > 6 && i > 2 && i < totalPages - 1 && Math.abs(i - page) > 1) {
      if (i === 3 || i === totalPages - 2) btns.push(`<span style="padding:0 6px">…</span>`);
      continue;
    }
    btns.push(`<button type="button" ${onPageChangeAttr}="${i}" class="${i === page ? 'active' : ''}" aria-current="${i === page ? 'page' : 'false'}">${i}</button>`);
  }
  btns.push(`<button type="button" ${onPageChangeAttr}="${page + 1}" ${page >= totalPages ? 'disabled' : ''} aria-label="Next page">›</button>`);
  return `
    <div class="pagination">
      <span>Showing <strong>${start}–${end}</strong> of <strong>${total}</strong></span>
      <div class="pagination-btns">${btns.join('')}</div>
    </div>
  `;
}

export function statusBadgeClass(status) {
  const s = String(status ?? '').toLowerCase();
  if (['paid', 'present', 'approved', 'resolved', 'valid', 'published', 'active', 'graded', 'submitted'].includes(s)) return 'badge-success';
  if (['pending', 'leave', 'under review', 'in progress', 'draft', 'upcoming', 'partial'].includes(s)) return 'badge-warning';
  if (['absent', 'overdue', 'rejected', 'invalid', 'urgent', 'important', 'closed'].includes(s)) return 'badge-danger';
  if (['received', 'scheduled', 'new', 'pinned'].includes(s)) return 'badge-info';
  return 'badge-neutral';
}
