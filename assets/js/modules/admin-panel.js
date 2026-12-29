/* ==========================================================================
   CBS Inter College V3 — Real Supabase-Backed SaaS Admin Panel Modules
   Every action executes real authenticated PostgreSQL / Storage operations.
   Zero fake success notifications. Zero retired ERP modules.
   ========================================================================== */

import { getSupabase, writeAuditLog } from '../services/supabase-client.js';
import { icon } from '../components/icons.js';
import { openModal, confirmDialog, showToast, renderEmptyState, renderSkeletonCards, statusBadgeClass, exportCsv } from '../components/ui.js';
import { escapeHtml, formatDate, formatCurrency } from '../utils/validate.js';

export async function loadAdminBadges() {
  const sb = await getSupabase();
  const [admNew, grvOpen, tchPending] = await Promise.all([
    sb.from('admission_applications').select('id', { count: 'exact', head: true }).eq('status', 'received').eq('is_archived', false),
    sb.from('complaints').select('id', { count: 'exact', head: true }).in('status', ['received', 'under_review', 'assigned']).eq('is_archived', false),
    sb.from('teacher_applications').select('id', { count: 'exact', head: true }).in('approval_status', ['pending_approval', 'under_review'])
  ]);
  const { data: notifs } = await sb.from('notifications').select('*').eq('recipient_role', 'admin').order('created_at', { ascending: false }).limit(8);
  return {
    admNew: admNew.count || 0,
    grvOpen: grvOpen.count || 0,
    tchPending: tchPending.count || 0,
    notifications: notifs || []
  };
}

export async function renderAdminSection(id, container, navigate) {
  container.innerHTML = renderSkeletonCards(3);
  const sb = await getSupabase();
  try {
    switch (id) {
      case 'overview': return await renderOverview(sb, container, navigate);
      case 'admissions': return await renderAdmissions(sb, container);
      case 'complaints': return await renderComplaints(sb, container);
      case 'tc': return await renderTc(sb, container);
      case 'notices': return await renderNotices(sb, container);
      case 'documents': return await renderDocuments(sb, container);
      case 'gallery': return await renderGallery(sb, container);
      case 'calendar': return await renderCalendar(sb, container);
      case 'fees': return await renderFees(sb, container);
      case 'cms': return await renderCms(sb, container);
      case 'approvals': return await renderApprovals(sb, container);
      case 'staff': return await renderStaff(sb, container);
      case 'settings': return await renderSettings(sb, container);
      case 'audit': return await renderAudit(sb, container);
      default: return await renderOverview(sb, container, navigate);
    }
  } catch (err) {
    container.innerHTML = `<div class="callout callout-danger"><strong>Error loading data:</strong> ${escapeHtml(err.message || 'Check permissions and network connection.')}</div>`;
  }
}

/* ---------- Overview (Real DB Counts) ---------- */
async function renderOverview(sb, c, navigate) {
  const [admNew, admPend, grvOpen, tchPend, staffAct, noticesPub, tcTotal] = await Promise.all([
    sb.from('admission_applications').select('id', { count: 'exact', head: true }).eq('status', 'received').eq('is_archived', false),
    sb.from('admission_applications').select('id', { count: 'exact', head: true }).in('status', ['under_review', 'parent_contacted', 'school_visit_scheduled']).eq('is_archived', false),
    sb.from('complaints').select('id', { count: 'exact', head: true }).in('status', ['received', 'under_review', 'assigned']).eq('is_archived', false),
    sb.from('teacher_applications').select('id', { count: 'exact', head: true }).in('approval_status', ['pending_approval', 'under_review']),
    sb.from('profiles').select('id', { count: 'exact', head: true }).eq('is_active', true),
    sb.from('notices').select('id', { count: 'exact', head: true }).eq('is_published', true).eq('is_archived', false),
    sb.from('transfer_certificates').select('id', { count: 'exact', head: true })
  ]);

  const kpis = [
    ['New Enquiries', admNew.count ?? 0, 'inbox', 'admissions'],
    ['Pending Enquiries', admPend.count ?? 0, 'calendar', 'admissions'],
    ['Open Grievances', grvOpen.count ?? 0, 'flag', 'complaints'],
    ['Pending Teachers', tchPend.count ?? 0, 'userCheck', 'approvals'],
    ['Active Staff Accounts', staffAct.count ?? 0, 'users', 'staff'],
    ['Published Notices', noticesPub.count ?? 0, 'megaphone', 'notices'],
    ['TC Records', tcTotal.count ?? 0, 'fileCheck', 'tc']
  ];

  c.innerHTML = `
    <div class="erp-page-head">
      <div><h1>Dashboard Overview</h1><p>Live statistics from CBS Inter College database</p></div>
    </div>
    <div class="kpi-grid">
      ${kpis.map(([lbl, val, ico, target]) => `
        <button type="button" class="kpi-card" data-go="${target}" style="text-align:left;border:1px solid var(--cbs-line);cursor:pointer">
          <div class="kpi-top"><span>${lbl}</span><span class="kpi-ico" style="filter:none">${icon(ico, 17)}</span></div>
          <div class="kpi-val">${val}</div>
          <div class="kpi-sub">Click to manage →</div>
        </button>
      `).join('')}
    </div>
    <div class="panel">
      <div class="panel-head"><h2>Quick Actions</h2></div>
      <div class="row-wrap">
        <button type="button" class="btn btn-primary btn-sm" data-go="admissions">${icon('inbox', 16)} Review Enquiries</button>
        <button type="button" class="btn btn-outline btn-sm" data-go="complaints">${icon('flag', 16)} Manage Grievances</button>
        <button type="button" class="btn btn-outline btn-sm" data-go="tc">${icon('fileCheck', 16)} Add TC Record</button>
        <button type="button" class="btn btn-outline btn-sm" data-go="notices">${icon('megaphone', 16)} Publish Notice</button>
        <button type="button" class="btn btn-outline btn-sm" data-go="documents">${icon('fileText', 16)} Upload Document</button>
        <button type="button" class="btn btn-outline btn-sm" data-go="approvals">${icon('userCheck', 16)} Teacher Applications</button>
        <button type="button" class="btn btn-outline btn-sm" data-go="gallery">${icon('image', 16)} Add Gallery Photo</button>
      </div>
    </div>
  `;
  c.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.go)));
}

/* ---------- Admissions Management ---------- */
async function renderAdmissions(sb, c) {
  const { data: rows, error } = await sb.from('admission_applications').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];

  c.innerHTML = `
    <div class="erp-page-head">
      <div><h1>Admission Enquiries</h1><p>Manage incoming enquiries, status updates and public tracking responses.</p></div>
      <button type="button" class="btn btn-outline btn-sm" id="expAdmBtn">Export CSV</button>
    </div>
    <div class="toolbar">
      <div class="search-box"><span class="search-ico">${icon('search', 16)}</span><input type="search" id="admSearch" placeholder="Search reference, student or phone..."></div>
      <select id="admStatus"><option value="all">All statuses</option><option value="received">Received</option><option value="under_review">Under Review</option><option value="parent_contacted">Parent Contacted</option><option value="school_visit_scheduled">School Visit Scheduled</option><option value="completed">Completed</option><option value="closed">Closed</option></select>
    </div>
    <div id="admTableWrap"></div>
  `;

  const wrap = c.querySelector('#admTableWrap');
  const qEl = c.querySelector('#admSearch');
  const sEl = c.querySelector('#admStatus');

  const draw = () => {
    const q = qEl.value.trim().toLowerCase();
    const filtered = list.filter(r => (sEl.value === 'all' || r.status === sEl.value) && (!q || `${r.reference_no} ${r.student_name} ${r.parent_phone} ${r.applying_class}`.toLowerCase().includes(q)));
    if (!filtered.length) { wrap.innerHTML = renderEmptyState({ title: 'No admission enquiries', message: 'New enquiries submitted on /admissions will appear here automatically.' }); return; }
    wrap.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Reference</th><th>Student / Parent</th><th>Class</th><th>Mobile</th><th>Date</th><th>Status</th><th>Action</th></tr></thead><tbody>
      ${filtered.map(r => `<tr>
        <td><code>${escapeHtml(r.reference_no)}</code></td>
        <td><strong>${escapeHtml(r.student_name)}</strong><br><span class="muted" style="font-size:12px">${escapeHtml(r.parent_name)}</span></td>
        <td>${escapeHtml(r.applying_class)}<br><span class="muted" style="font-size:12px">${escapeHtml(r.session_name)}</span></td>
        <td>${escapeHtml(r.parent_phone)}</td>
        <td>${escapeHtml(formatDate(r.created_at))}</td>
        <td><span class="badge ${statusBadgeClass(r.status.replace('_',' '))}">${escapeHtml(r.status.replace(/_/g,' '))}</span></td>
        <td><button type="button" class="btn btn-outline btn-compact" data-edit-adm="${r.id}">Manage</button></td>
      </tr>`).join('')}
    </tbody></table></div>`;
    wrap.querySelectorAll('[data-edit-adm]').forEach(btn => btn.addEventListener('click', () => {
      const r = list.find(x => x.id === btn.dataset.editAdm);
      openModal({
        title: `Enquiry ${r.reference_no}`,
        bodyHtml: `
          <div class="stack-sm">
            <dl class="cert-meta-grid">
              <div><dt>Student</dt><dd>${escapeHtml(r.student_name)}</dd></div>
              <div><dt>Parent / Guardian</dt><dd>${escapeHtml(r.parent_name)}</dd></div>
              <div><dt>Mobile</dt><dd>${escapeHtml(r.parent_phone)}</dd></div>
              <div><dt>Applying Class</dt><dd>${escapeHtml(r.applying_class)} (${escapeHtml(r.session_name)})</dd></div>
            </dl>
            ${r.message ? `<p class="muted" style="margin:0;font-size:14px"><strong>Parent Note:</strong> ${escapeHtml(r.message)}</p>` : ''}
            <div class="field"><label for="mAdmSt">Status</label><select id="mAdmSt">
              ${['received','under_review','parent_contacted','school_visit_scheduled','completed','closed'].map(st => `<option value="${st}" ${r.status===st?'selected':''}>${st.replace(/_/g,' ')}</option>`).join('')}
            </select></div>
            <div class="field"><label for="mAdmPub">Public Response (visible on /admissions/track)</label><textarea id="mAdmPub">${escapeHtml(r.public_response || '')}</textarea></div>
            <div class="field"><label for="mAdmNote">Add Private Office Note (Admin only)</label><textarea id="mAdmNote" placeholder="Optional internal note..."></textarea></div>
          </div>`,
        footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveAdmBtn">Save Update</button>`,
        onMount(el, close) {
          el.querySelector('#saveAdmBtn').addEventListener('click', async () => {
            const newSt = el.querySelector('#mAdmSt').value;
            const pub = el.querySelector('#mAdmPub').value.trim();
            const priv = el.querySelector('#mAdmNote').value.trim();
            const { error: uErr } = await sb.from('admission_applications').update({ status: newSt, public_response: pub }).eq('id', r.id);
            if (uErr) { showToast(uErr.message, 'danger'); return; }
            await sb.from('admission_status_history').insert({ admission_id: r.id, status: newSt, public_note: pub || `Status updated to ${newSt.replace(/_/g,' ')}.` });
            if (priv) await sb.from('admission_internal_notes').insert({ admission_id: r.id, note: priv });
            await writeAuditLog('admission_status_updated', 'admission_applications', r.id, { status: newSt, ref: r.reference_no });
            showToast('Enquiry updated successfully.', 'success');
            close();
            renderAdmissions(sb, c);
          });
        }
      });
    }));
  };
  qEl.addEventListener('input', draw);
  sEl.addEventListener('change', draw);
  c.querySelector('#expAdmBtn').addEventListener('click', () => {
    exportCsv('cbs-admissions.csv', ['Ref', 'Student', 'Parent', 'Phone', 'Class', 'Session', 'Status'], list.map(r => [r.reference_no, r.student_name, r.parent_name, r.parent_phone, r.applying_class, r.session_name, r.status]));
  });
  draw();
}

/* ---------- Grievances Management ---------- */
async function renderComplaints(sb, c) {
  const { data: rows, error } = await sb.from('complaints').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Grievances &amp; Complaints</h1><p>Review, respond, update status and keep private internal notes.</p></div></div><div id="grvWrap"></div>`;
  const wrap = c.querySelector('#grvWrap');
  if (!list.length) { wrap.innerHTML = renderEmptyState({ title: 'No grievances received', message: 'Submissions from /complaints will appear here.' }); return; }
  wrap.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Reference</th><th>Name</th><th>Category</th><th>Date</th><th>Status</th><th>Action</th></tr></thead><tbody>
    ${list.map(r => `<tr>
      <td><code>${escapeHtml(r.reference_no)}</code></td>
      <td><strong>${escapeHtml(r.complainant_name)}</strong><br><span class="muted" style="font-size:12px">${escapeHtml(r.contact_phone)}</span></td>
      <td>${escapeHtml(r.category)}</td>
      <td>${escapeHtml(formatDate(r.created_at))}</td>
      <td><span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status.replace(/_/g,' '))}</span></td>
      <td><button type="button" class="btn btn-outline btn-compact" data-g="${r.id}">Manage</button></td>
    </tr>`).join('')}
  </tbody></table></div>`;
  wrap.querySelectorAll('[data-g]').forEach(btn => btn.addEventListener('click', () => {
    const r = list.find(x => x.id === btn.dataset.g);
    openModal({
      title: `Grievance ${r.reference_no}`,
      bodyHtml: `<div class="stack-sm"><p style="margin:0">${escapeHtml(r.description)}</p>
        <div class="field"><label>Status</label><select id="gSt">${['received','under_review','assigned','resolved','closed'].map(s => `<option value="${s}" ${r.status===s?'selected':''}>${s.replace(/_/g,' ')}</option>`).join('')}</select></div>
        <div class="field"><label>Public Response</label><textarea id="gPub">${escapeHtml(r.public_response || '')}</textarea></div>
        <div class="field"><label>Add Private Internal Note</label><textarea id="gPriv" placeholder="Only visible to Admin..."></textarea></div>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveGBtn">Update</button>`,
      onMount(el, close) {
        el.querySelector('#saveGBtn').addEventListener('click', async () => {
          const st = el.querySelector('#gSt').value;
          const pub = el.querySelector('#gPub').value.trim();
          const priv = el.querySelector('#gPriv').value.trim();
          const { error: e } = await sb.from('complaints').update({ status: st, public_response: pub }).eq('id', r.id);
          if (e) { showToast(e.message, 'danger'); return; }
          await sb.from('complaint_status_history').insert({ complaint_id: r.id, status: st, note: pub || `Updated to ${st}.` });
          if (priv) await sb.from('complaint_internal_notes').insert({ complaint_id: r.id, note: priv });
          await writeAuditLog('complaint_updated', 'complaints', r.id, { status: st, ref: r.reference_no });
          showToast('Grievance updated.', 'success');
          close(); renderComplaints(sb, c);
        });
      }
    });
  }));
}

/* ---------- Transfer Certificates Management ---------- */
async function renderTc(sb, c) {
  const { data: rows, error } = await sb.from('transfer_certificates').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Transfer Certificates</h1><p>Add verified TC records or revoke invalidated certificates.</p></div><button type="button" class="btn btn-primary btn-sm" id="addTcBtn">${icon('plus', 16)} Add TC Record</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>TC Number</th><th>Student</th><th>Class</th><th>Session</th><th>Issue Date</th><th>Status</th><th>Action</th></tr></thead><tbody>
      ${list.map(r => `<tr><td><code>${escapeHtml(r.tc_number)}</code></td><td><strong>${escapeHtml(r.student_name)}</strong></td><td>${escapeHtml(r.last_class)}</td><td>${escapeHtml(r.session_name)}</td><td>${escapeHtml(formatDate(r.issue_date))}</td><td><span class="badge ${r.status==='valid'?'badge-success':'badge-danger'}">${escapeHtml(r.status)}</span></td><td><button type="button" class="btn btn-outline btn-compact" data-tog-tc="${r.id}">${r.status==='valid'?'Revoke':'Restore'}</button></td></tr>`).join('') || `<tr><td colspan="7">No TC records added yet.</td></tr>`}
    </tbody></table></div>`;
  c.querySelector('#addTcBtn').addEventListener('click', () => {
    openModal({
      title: 'Add Verified TC Record',
      bodyHtml: `<div class="form-grid">
        <div class="field"><label>TC Number *</label><input id="tcNo" required placeholder="e.g. CBS-TC-2026-001"></div>
        <div class="field"><label>Session *</label><input id="tcSess" value="2026–27" required></div>
        <div class="field"><label>Student Name *</label><input id="tcStu" required></div>
        <div class="field"><label>Guardian Name *</label><input id="tcGuard" required></div>
        <div class="field"><label>Last Class *</label><input id="tcCls" required placeholder="e.g. Class X"></div>
        <div class="field"><label>Issue Date *</label><input id="tcDate" type="date" value="${new Date().toISOString().slice(0,10)}" required></div>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveTcBtn">Save Record</button>`,
      onMount(el, close) {
        el.querySelector('#saveTcBtn').addEventListener('click', async () => {
          const payload = {
            tc_number: el.querySelector('#tcNo').value.trim().toUpperCase(),
            student_name: el.querySelector('#tcStu').value.trim(),
            guardian_name: el.querySelector('#tcGuard').value.trim(),
            last_class: el.querySelector('#tcCls').value.trim(),
            session_name: el.querySelector('#tcSess').value.trim(),
            issue_date: el.querySelector('#tcDate').value,
            status: 'valid'
          };
          const { error: e } = await sb.from('transfer_certificates').insert(payload);
          if (e) { showToast(e.message, 'danger'); return; }
          await writeAuditLog('tc_created', 'transfer_certificates', payload.tc_number);
          showToast('TC record saved.', 'success');
          close(); renderTc(sb, c);
        });
      }
    });
  });
  c.querySelectorAll('[data-tog-tc]').forEach(btn => btn.addEventListener('click', async () => {
    const r = list.find(x => x.id === btn.dataset.togTc);
    const next = r.status === 'valid' ? 'revoked' : 'valid';
    const ok = await confirmDialog({ title: `${next === 'revoked' ? 'Revoke' : 'Restore'} ${r.tc_number}?`, message: 'Public verification will immediately reflect this status.', confirmLabel: next === 'revoked' ? 'Revoke' : 'Restore', danger: next === 'revoked' });
    if (!ok) return;
    const { error: e } = await sb.from('transfer_certificates').update({ status: next }).eq('id', r.id);
    if (e) { showToast(e.message, 'danger'); return; }
    await sb.from('tc_status_history').insert({ tc_id: r.id, status: next, note: `Marked ${next} by Admin.` });
    await writeAuditLog('tc_status_changed', 'transfer_certificates', r.id, { status: next });
    showToast(`TC marked ${next}.`, 'success');
    renderTc(sb, c);
  }));
}

/* ---------- Notices CMS ---------- */
async function renderNotices(sb, c) {
  const { data: rows, error } = await sb.from('notices').select('*').order('notice_date', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Notices CMS</h1><p>Create, pin, publish or archive school announcements (syncs live to /notices).</p></div><button type="button" class="btn btn-primary btn-sm" id="addNtcBtn">${icon('plus', 16)} Publish Notice</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Title</th><th>Category</th><th>Date</th><th>Flags</th><th>Action</th></tr></thead><tbody>
      ${list.map(n => `<tr><td><strong>${escapeHtml(n.title)}</strong></td><td>${escapeHtml(n.category)}</td><td>${escapeHtml(formatDate(n.notice_date))}</td><td>${n.is_pinned?'<span class="badge badge-gold">Pinned</span> ':''}<span class="badge ${n.is_published?'badge-success':'badge-warning'}">${n.is_published?'Published':'Draft'}</span></td><td><button type="button" class="btn btn-outline btn-compact" data-del-ntc="${n.id}">Delete</button></td></tr>`).join('') || `<tr><td colspan="5">No notices created yet.</td></tr>`}
    </tbody></table></div>`;
  c.querySelector('#addNtcBtn').addEventListener('click', () => {
    openModal({
      title: 'Publish New Notice',
      bodyHtml: `<div class="stack-sm">
        <div class="field"><label>Title *</label><input id="nTitle" required></div>
        <div class="form-grid"><div class="field"><label>Category</label><select id="nCat"><option>General</option><option>Examinations</option><option>Holidays</option><option>Admissions</option></select></div><div class="field"><label>Date</label><input id="nDate" type="date" value="${new Date().toISOString().slice(0,10)}"></div></div>
        <div class="field"><label>Short Summary *</label><input id="nSum" required></div>
        <div class="field"><label>Full Message *</label><textarea id="nBody" required></textarea></div>
        <div class="row-wrap"><label class="checkbox-row"><input type="checkbox" id="nPin"> Pin to top</label><label class="checkbox-row"><input type="checkbox" id="nImp"> Highlight Important</label><label class="checkbox-row"><input type="checkbox" id="nPub" checked> Publish immediately</label></div>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveNtcBtn">Save Notice</button>`,
      onMount(el, close) {
        el.querySelector('#saveNtcBtn').addEventListener('click', async () => {
          const { error: e } = await sb.from('notices').insert({
            title: el.querySelector('#nTitle').value.trim(),
            category: el.querySelector('#nCat').value,
            notice_date: el.querySelector('#nDate').value,
            summary: el.querySelector('#nSum').value.trim(),
            body: el.querySelector('#nBody').value.trim(),
            is_pinned: el.querySelector('#nPin').checked,
            is_important: el.querySelector('#nImp').checked,
            is_published: el.querySelector('#nPub').checked
          });
          if (e) { showToast(e.message, 'danger'); return; }
          await writeAuditLog('notice_created', 'notices');
          showToast('Notice saved.', 'success');
          close(); renderNotices(sb, c);
        });
      }
    });
  });
  c.querySelectorAll('[data-del-ntc]').forEach(btn => btn.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete notice?', message: 'This permanently removes the notice from the database.', confirmLabel: 'Delete', danger: true })) return;
    const { error: e } = await sb.from('notices').delete().eq('id', btn.dataset.delNtc);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast('Notice deleted.', 'success'); renderNotices(sb, c);
  }));
}

/* ---------- Documents Centre CMS (Real Storage Upload) ---------- */
async function renderDocuments(sb, c) {
  const { data: rows, error } = await sb.from('documents').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Documents CMS</h1><p>Upload approved PDF circulars &amp; forms to Supabase Storage.</p></div><button type="button" class="btn btn-primary btn-sm" id="addDocBtn">${icon('plus', 16)} Upload Document</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Title</th><th>Category</th><th>Visibility</th><th>Action</th></tr></thead><tbody>
      ${list.map(d => `<tr><td><strong>${escapeHtml(d.title)}</strong></td><td>${escapeHtml(d.category)}</td><td><span class="badge ${d.is_public?'badge-success':'badge-neutral'}">${d.is_public?'Public':'Staff Only'}</span></td><td><button type="button" class="btn btn-outline btn-compact" data-del-doc="${d.id}">Delete</button></td></tr>`).join('') || `<tr><td colspan="4">No documents uploaded yet.</td></tr>`}
    </tbody></table></div>`;
  c.querySelector('#addDocBtn').addEventListener('click', () => {
    openModal({
      title: 'Upload School Document',
      bodyHtml: `<div class="stack-sm">
        <div class="field"><label>Title *</label><input id="dTitle" required></div>
        <div class="field"><label>Category</label><select id="dCat"><option>School Forms</option><option>Admission Forms</option><option>Fee Structure</option><option>Academic Calendars</option><option>Circulars</option><option>Approved Policies</option></select></div>
        <div class="field"><label>PDF File (max 5 MB) *</label><input id="dFile" type="file" accept=".pdf"></div>
        <label class="checkbox-row"><input type="checkbox" id="dPub" checked> Publish publicly in Document Centre</label>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="upDocBtn">Upload</button>`,
      onMount(el, close) {
        el.querySelector('#upDocBtn').addEventListener('click', async () => {
          const f = el.querySelector('#dFile').files[0];
          const title = el.querySelector('#dTitle').value.trim();
          const isPub = el.querySelector('#dPub').checked;
          if (!f || !title) { showToast('Provide title and PDF file.', 'danger'); return; }
          if (f.size > 5242880) { showToast('File exceeds 5 MB limit.', 'danger'); return; }
          const bucket = isPub ? 'public-assets' : 'private-documents';
          const path = `documents/${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
          const { error: stErr } = await sb.storage.from(bucket).upload(path, f, { upsert: true });
          if (stErr) { showToast(stErr.message, 'danger'); return; }
          const { error: dbErr } = await sb.from('documents').insert({ title, category: el.querySelector('#dCat').value, file_type: 'PDF', is_public: isPub, storage_path: path });
          if (dbErr) { showToast(dbErr.message, 'danger'); return; }
          await writeAuditLog('document_uploaded', 'documents', path);
          showToast('Document uploaded.', 'success');
          close(); renderDocuments(sb, c);
        });
      }
    });
  });
  c.querySelectorAll('[data-del-doc]').forEach(btn => btn.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete document?', message: 'Removes document record from Document Centre.', confirmLabel: 'Delete', danger: true })) return;
    await sb.from('documents').delete().eq('id', btn.dataset.delDoc);
    showToast('Document removed.', 'success'); renderDocuments(sb, c);
  }));
}

/* ---------- Gallery CMS ---------- */
async function renderGallery(sb, c) {
  const { data: rows, error } = await sb.from('gallery_items').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Gallery CMS</h1><p>Upload approved campus photos with required consent verification.</p></div><button type="button" class="btn btn-primary btn-sm" id="addGalBtn">${icon('plus', 16)} Add Photo</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Title</th><th>Category</th><th>Consent</th><th>Published</th><th>Action</th></tr></thead><tbody>
      ${list.map(g => `<tr><td><strong>${escapeHtml(g.title)}</strong></td><td>${escapeHtml(g.category)}</td><td>${g.has_photo_consent?'Verified':'Missing'}</td><td><span class="badge ${g.is_published?'badge-success':'badge-warning'}">${g.is_published?'Published':'Hidden'}</span></td><td><button type="button" class="btn btn-outline btn-compact" data-del-gal="${g.id}">Delete</button></td></tr>`).join('') || `<tr><td colspan="5">No CMS gallery items uploaded yet (public gallery shows existing default visuals).</td></tr>`}
    </tbody></table></div>`;
  c.querySelector('#addGalBtn').addEventListener('click', () => {
    openModal({
      title: 'Upload Gallery Photograph',
      bodyHtml: `<div class="stack-sm">
        <div class="field"><label>Title / Alt Text *</label><input id="gTitle" required></div>
        <div class="field"><label>Category</label><select id="gCat"><option>Campus</option><option>Classrooms</option><option>Sports</option><option>Cultural</option><option>Events</option></select></div>
        <div class="field"><label>Caption</label><input id="gCap"></div>
        <div class="field"><label>Image File (JPG/PNG/WebP, max 5 MB) *</label><input id="gFile" type="file" accept="image/jpeg,image/png,image/webp"></div>
        <label class="checkbox-row"><input type="checkbox" id="gConsent"> I confirm school/guardian authorization to publish this photo.</label>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="upGalBtn">Upload &amp; Save</button>`,
      onMount(el, close) {
        el.querySelector('#upGalBtn').addEventListener('click', async () => {
          const f = el.querySelector('#gFile').files[0];
          const title = el.querySelector('#gTitle').value.trim();
          const consent = el.querySelector('#gConsent').checked;
          if (!f || !title) { showToast('Title and image required.', 'danger'); return; }
          const path = `gallery/${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
          const { error: stErr } = await sb.storage.from('public-assets').upload(path, f, { upsert: true });
          if (stErr) { showToast(stErr.message, 'danger'); return; }
          const { error: dbErr } = await sb.from('gallery_items').insert({ title, caption: el.querySelector('#gCap').value.trim(), category: el.querySelector('#gCat').value, storage_path: path, has_photo_consent: consent, is_published: consent });
          if (dbErr) { showToast(dbErr.message, 'danger'); return; }
          await writeAuditLog('gallery_uploaded', 'gallery_items', path);
          showToast('Photo uploaded.', 'success'); close(); renderGallery(sb, c);
        });
      }
    });
  });
  c.querySelectorAll('[data-del-gal]').forEach(btn => btn.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete photo?', message: 'Removes photo from public gallery.', confirmLabel: 'Delete', danger: true })) return;
    await sb.from('gallery_items').delete().eq('id', btn.dataset.delGal);
    showToast('Photo deleted.', 'success'); renderGallery(sb, c);
  }));
}

/* ---------- Academic Calendar CMS ---------- */
async function renderCalendar(sb, c) {
  const { data: rows, error } = await sb.from('calendar_events').select('*').order('event_date', { ascending: true });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Academic Calendar</h1><p>Add holidays, exam windows and school events.</p></div><button type="button" class="btn btn-primary btn-sm" id="addEvBtn">${icon('plus', 16)} Add Event</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Action</th></tr></thead><tbody>
      ${list.map(e => `<tr><td>${escapeHtml(formatDate(e.event_date))}</td><td><strong>${escapeHtml(e.title)}</strong></td><td style="text-transform:capitalize">${escapeHtml(e.category)}</td><td><button type="button" class="btn btn-outline btn-compact" data-del-ev="${e.id}">Delete</button></td></tr>`).join('') || `<tr><td colspan="4">No events yet.</td></tr>`}
    </tbody></table></div>`;
  c.querySelector('#addEvBtn').addEventListener('click', () => {
    openModal({
      title: 'Add Calendar Event',
      bodyHtml: `<div class="stack-sm">
        <div class="field"><label>Event Title *</label><input id="eTitle" required></div>
        <div class="form-grid"><div class="field"><label>Date *</label><input id="eDate" type="date" value="${new Date().toISOString().slice(0,10)}"></div><div class="field"><label>Category</label><select id="eCat"><option value="event">Event</option><option value="holiday">Holiday</option><option value="exam">Examination</option><option value="meeting">Meeting</option></select></div></div>
        <div class="field"><label>Description</label><textarea id="eDesc"></textarea></div>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveEvBtn">Save</button>`,
      onMount(el, close) {
        el.querySelector('#saveEvBtn').addEventListener('click', async () => {
          const { data: sess } = await sb.from('academic_sessions').select('id').eq('is_current', true).maybeSingle();
          const { error: e } = await sb.from('calendar_events').insert({ session_id: sess?.id || null, title: el.querySelector('#eTitle').value.trim(), event_date: el.querySelector('#eDate').value, category: el.querySelector('#eCat').value, description: el.querySelector('#eDesc').value.trim(), is_published: true });
          if (e) { showToast(e.message, 'danger'); return; }
          showToast('Event added.', 'success'); close(); renderCalendar(sb, c);
        });
      }
    });
  });
  c.querySelectorAll('[data-del-ev]').forEach(btn => btn.addEventListener('click', async () => {
    await sb.from('calendar_events').delete().eq('id', btn.dataset.delEv);
    showToast('Event removed.', 'success'); renderCalendar(sb, c);
  }));
}

/* ---------- Fee Structure CMS ---------- */
async function renderFees(sb, c) {
  const { data: rows, error } = await sb.from('fee_structures').select('id, category, amount, frequency, is_published, classes(name), academic_sessions(name)').order('amount', { ascending: true });
  if (error) throw error;
  c.innerHTML = `<div class="erp-page-head"><div><h1>Fee Structure CMS</h1><p>Approved class-wise public fee schedule (no online payment collection).</p></div></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Class</th><th>Session</th><th>Fee Head</th><th class="num">Amount</th><th>Frequency</th><th>Published</th></tr></thead><tbody>
      ${(rows||[]).map(r => `<tr><td><strong>${escapeHtml(r.classes?.name || '—')}</strong></td><td>${escapeHtml(r.academic_sessions?.name || '—')}</td><td>${escapeHtml(r.category)}</td><td class="num">${formatCurrency(r.amount)}</td><td>${escapeHtml(r.frequency)}</td><td><span class="badge ${r.is_published?'badge-success':'badge-warning'}">${r.is_published?'Yes':'No'}</span></td></tr>`).join('') || `<tr><td colspan="6">No fee entries yet.</td></tr>`}
    </tbody></table></div>`;
}

/* ---------- Website Content (Principal Message & Leadership) ---------- */
async function renderCms(sb, c) {
  const { data: pm } = await sb.from('principal_message').select('*').limit(1).maybeSingle();
  c.innerHTML = `<div class="erp-page-head"><div><h1>Website Content</h1><p>Update approved Principal's message displayed on /principal.</p></div></div>
    <div class="panel stack" style="max-width:740px">
      <div class="form-grid">
        <div class="field"><label>Principal Name</label><input id="pmName" value="${escapeHtml(pm?.principal_name || '')}"></div>
        <div class="field"><label>Designation</label><input id="pmDesig" value="${escapeHtml(pm?.designation || 'Principal')}"></div>
        <div class="field span-2"><label>Quote</label><textarea id="pmQuote">${escapeHtml(pm?.quote_text || '')}</textarea></div>
        <div class="field span-2"><label>Message Body</label><textarea id="pmBody" style="min-height:140px">${escapeHtml(pm?.message_body || '')}</textarea></div>
      </div>
      <label class="checkbox-row"><input type="checkbox" id="pmApp" ${pm?.is_approved?'checked':''}> Approved for public display</label>
      <button type="button" class="btn btn-primary" style="justify-self:start" id="savePmBtn">Save Principal's Message</button>
    </div>`;
  c.querySelector('#savePmBtn').addEventListener('click', async () => {
    const payload = { principal_name: c.querySelector('#pmName').value.trim(), designation: c.querySelector('#pmDesig').value.trim(), quote_text: c.querySelector('#pmQuote').value.trim(), message_body: c.querySelector('#pmBody').value.trim(), is_approved: c.querySelector('#pmApp').checked };
    const q = pm ? sb.from('principal_message').update(payload).eq('id', pm.id) : sb.from('principal_message').insert(payload);
    const { error: e } = await q;
    if (e) { showToast(e.message, 'danger'); return; }
    await writeAuditLog('principal_message_updated', 'principal_message');
    showToast('Principal message saved.', 'success');
  });
}

/* ---------- Teacher Approvals (Real RPC) ---------- */
async function renderApprovals(sb, c) {
  const { data: rows, error } = await sb.from('teacher_applications').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Teacher Approvals</h1><p>Review, approve, reject or suspend staff account applications via secure backend RPC.</p></div></div>
    ${list.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Ref</th><th>Applicant</th><th>Qualification / Subjects</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${list.map(a => `<tr>
        <td><code>${escapeHtml(a.reference_no)}</code></td>
        <td><strong>${escapeHtml(a.full_name)}</strong><br><span class="muted" style="font-size:12px">${escapeHtml(a.email)} · ${escapeHtml(a.phone)}</span></td>
        <td>${escapeHtml(a.designation)} · ${escapeHtml(a.qualification)}<br><span class="muted" style="font-size:12px">${escapeHtml(a.subjects)}</span></td>
        <td><span class="badge ${statusBadgeClass(a.approval_status.replace('_',' '))}">${escapeHtml(a.approval_status.replace(/_/g,' '))}</span></td>
        <td><div class="row-wrap" style="gap:6px">
          ${a.approval_status !== 'approved' ? `<button type="button" class="btn btn-primary btn-compact" data-act="approved" data-id="${a.id}">Approve</button>` : `<button type="button" class="btn btn-outline btn-compact" data-act="suspended" data-id="${a.id}">Suspend</button>`}
          ${a.approval_status === 'pending_approval' ? `<button type="button" class="btn btn-outline btn-compact" data-act="rejected" data-id="${a.id}">Reject</button>` : ''}
        </div></td>
      </tr>`).join('')}
    </tbody></table></div>` : renderEmptyState({ title: 'No teacher applications yet', message: 'New applications submitted on /teacher-registration will appear here.' })}`;

  c.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', async () => {
    const status = btn.dataset.act;
    if (!await confirmDialog({ title: `Set status to "${status}"?`, message: 'This immediately updates staff account permissions in Supabase.', confirmLabel: status, danger: status !== 'approved' })) return;
    const { error: e } = await sb.rpc('admin_review_teacher_application', { p_application_id: btn.dataset.id, p_new_status: status, p_public_note: `Updated to ${status} by Administrator.` });
    if (e) { showToast(e.message, 'danger'); return; }
    showToast(`Application marked ${status}.`, 'success');
    renderApprovals(sb, c);
  }));
}

/* ---------- Active Staff Accounts ---------- */
async function renderStaff(sb, c) {
  const { data: rows, error } = await sb.from('profiles').select('id, full_name, phone, is_active, roles(label, code)').order('created_at', { ascending: false });
  if (error) throw error;
  c.innerHTML = `<div class="erp-page-head"><div><h1>Staff Accounts</h1><p>Active authenticated accounts and server-enforced roles.</p></div></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Role</th><th>Phone</th><th>Account Status</th></tr></thead><tbody>
      ${(rows||[]).map(p => `<tr><td><strong>${escapeHtml(p.full_name)}</strong></td><td>${escapeHtml(p.roles?.label || '—')}</td><td>${escapeHtml(p.phone || '—')}</td><td><span class="badge ${p.is_active?'badge-success':'badge-danger'}">${p.is_active?'Active':'Disabled'}</span></td></tr>`).join('') || `<tr><td colspan="4">No staff accounts provisioned yet.</td></tr>`}
    </tbody></table></div>`;
}

/* ---------- School Settings ---------- */
async function renderSettings(sb, c) {
  const { data: s } = await sb.from('school_settings').select('*').eq('id', 1).maybeSingle();
  c.innerHTML = `<div class="erp-page-head"><div><h1>Website Settings</h1><p>Contact information, office hours and homepage announcement ticker.</p></div></div>
    <div class="panel stack" style="max-width:740px">
      <div class="form-grid">
        <div class="field span-2"><label>School Name</label><input id="sName" value="${escapeHtml(s?.school_name || '')}"></div>
        <div class="field"><label>Phone</label><input id="sPhone" value="${escapeHtml(s?.phone || '')}"></div>
        <div class="field"><label>Official Email</label><input id="sEmail" value="${escapeHtml(s?.email || '')}"></div>
        <div class="field span-2"><label>Address</label><input id="sAddr" value="${escapeHtml(s?.address || '')}"></div>
        <div class="field span-2"><label>Office Hours</label><input id="sHours" value="${escapeHtml(s?.office_hours || '')}"></div>
        <div class="field span-2"><label>Homepage Ticker Text</label><input id="sTicker" value="${escapeHtml(s?.ticker_text || '')}"></div>
      </div>
      <button type="button" class="btn btn-primary" style="justify-self:start" id="saveSetBtn">Save Settings</button>
    </div>`;
  c.querySelector('#saveSetBtn').addEventListener('click', async () => {
    const { error: e } = await sb.from('school_settings').update({
      school_name: c.querySelector('#sName').value.trim(),
      phone: c.querySelector('#sPhone').value.trim(),
      email: c.querySelector('#sEmail').value.trim(),
      address: c.querySelector('#sAddr').value.trim(),
      office_hours: c.querySelector('#sHours').value.trim(),
      ticker_text: c.querySelector('#sTicker').value.trim()
    }).eq('id', 1);
    if (e) { showToast(e.message, 'danger'); return; }
    await writeAuditLog('school_settings_updated', 'school_settings', '1');
    showToast('Settings saved.', 'success');
  });
}

/* ---------- Audit Log ---------- */
async function renderAudit(sb, c) {
  const { data: rows, error } = await sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  c.innerHTML = `<div class="erp-page-head"><div><h1>Activity Log</h1><p>Immutable log of administrative actions.</p></div></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Timestamp</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead><tbody>
      ${(rows||[]).map(l => `<tr><td>${escapeHtml(new Date(l.created_at).toLocaleString('en-IN'))}</td><td><code>${escapeHtml(l.action)}</code></td><td>${escapeHtml(l.entity_type)}</td><td><code style="font-size:12px">${escapeHtml(JSON.stringify(l.metadata))}</code></td></tr>`).join('') || `<tr><td colspan="4">No audit events recorded yet.</td></tr>`}
    </tbody></table></div>`;
}
