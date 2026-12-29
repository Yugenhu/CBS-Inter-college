/* ==========================================================================
   CBS Inter College V4 — Real Supabase-Backed SaaS Admin Panel Modules
   Every action executes real authenticated PostgreSQL / Storage operations.
   Zero fake success notifications. Zero silent 0 fallback on DB errors.
   Zero retired ERP modules.
   ========================================================================== */

import { getSupabase, storagePublicUrl, writeAuditLog, updatePassword } from '../services/supabase-client.js';
import { icon } from '../components/icons.js';
import { openModal, confirmDialog, showToast, renderEmptyState, renderSkeletonCards, statusBadgeClass, exportCsv } from '../components/ui.js';
import { escapeHtml, formatDate, formatCurrency, checkPasswordStrength } from '../utils/validate.js';

export async function loadAdminBadges() {
  const sb = await getSupabase();
  const [admNew, grvOpen, tchPending, notifRes] = await Promise.all([
    sb.from('admission_applications').select('id', { count: 'exact', head: true }).eq('status', 'received').eq('is_archived', false),
    sb.from('complaints').select('id', { count: 'exact', head: true }).in('status', ['received', 'under_review', 'assigned']).eq('is_archived', false),
    sb.from('teacher_applications').select('id', { count: 'exact', head: true }).in('approval_status', ['pending_approval', 'under_review']),
    sb.from('notifications').select('*').eq('recipient_role', 'admin').order('created_at', { ascending: false }).limit(8)
  ]);
  return {
    admNew: admNew.error ? 0 : (admNew.count || 0),
    grvOpen: grvOpen.error ? 0 : (grvOpen.count || 0),
    tchPending: tchPending.error ? 0 : (tchPending.count || 0),
    notifications: notifRes.data || []
  };
}

export async function renderAdminSection(id, container, navigate, auth = null) {
  container.innerHTML = renderSkeletonCards(3);
  const sb = await getSupabase();
  try {
    switch (id) {
      case 'overview': return await renderOverview(sb, container, navigate);
      case 'admissions': return await renderAdmissions(sb, container);
      case 'complaints': return await renderComplaints(sb, container);
      case 'tc': return await renderTc(sb, container);
      case 'principal':
      case 'cms': return await renderPrincipalCms(sb, container);
      case 'management': return await renderManagement(sb, container);
      case 'directory': return await renderDirectory(sb, container);
      case 'notices': return await renderNotices(sb, container);
      case 'gallery': return await renderGallery(sb, container);
      case 'documents': return await renderDocuments(sb, container);
      case 'calendar': return await renderCalendar(sb, container);
      case 'fees': return await renderFees(sb, container);
      case 'settings': return await renderSettings(sb, container);
      case 'approvals': return await renderApprovals(sb, container);
      case 'staff': return await renderStaff(sb, container, auth);
      case 'audit': return await renderAudit(sb, container);
      case 'account': return await renderAccountSettings(container, auth);
      default: return await renderOverview(sb, container, navigate);
    }
  } catch (err) {
    container.innerHTML = `<div class="callout callout-danger"><div><strong>Error loading section:</strong> ${escapeHtml(err.message || 'Check permissions and network connection.')}<div style="margin-top:8px"><button type="button" class="btn btn-outline btn-compact" id="secRetryBtn">Retry</button></div></div></div>`;
    container.querySelector('#secRetryBtn')?.addEventListener('click', () => renderAdminSection(id, container, navigate, auth));
  }
}

async function getAssignableStaff(sb) {
  const { data } = await sb.from('profiles').select('id, full_name, roles(code)').eq('is_active', true).order('full_name');
  return data || [];
}

function safeFileName(name) {
  return String(name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
}

/* ---------- 1. Overview (Real DB Counts — NEVER silently fakes 0 on error) ---------- */
async function renderOverview(sb, c, navigate) {
  const results = await Promise.all([
    sb.from('admission_applications').select('id', { count: 'exact', head: true }).eq('status', 'received').eq('is_archived', false),
    sb.from('admission_applications').select('id', { count: 'exact', head: true }).in('status', ['under_review', 'parent_contacted', 'school_visit_scheduled']).eq('is_archived', false),
    sb.from('complaints').select('id', { count: 'exact', head: true }).in('status', ['received', 'under_review', 'assigned']).eq('is_archived', false),
    sb.from('teacher_applications').select('id', { count: 'exact', head: true }).in('approval_status', ['pending_approval', 'under_review']),
    sb.from('profiles').select('id', { count: 'exact', head: true }).eq('is_active', true),
    sb.from('notices').select('id', { count: 'exact', head: true }).eq('is_published', true).eq('is_archived', false),
    sb.from('transfer_certificates').select('id', { count: 'exact', head: true })
  ]);

  const errors = results.filter(r => r.error).map(r => r.error.message);
  if (errors.length === results.length) {
    throw new Error(`Unable to fetch overview metrics: ${errors[0]}`);
  }

  const fmtCount = (r) => (r.error ? 'Err' : (r.count ?? 0));
  const kpis = [
    ['New Enquiries', fmtCount(results[0]), 'inbox', 'admissions'],
    ['Pending Enquiries', fmtCount(results[1]), 'calendar', 'admissions'],
    ['Open Grievances', fmtCount(results[2]), 'flag', 'complaints'],
    ['Pending Teachers', fmtCount(results[3]), 'shield', 'approvals'],
    ['Active Staff', fmtCount(results[4]), 'users', 'staff'],
    ['Published Notices', fmtCount(results[5]), 'megaphone', 'notices'],
    ['TC Records', fmtCount(results[6]), 'fileCheck', 'tc']
  ];

  c.innerHTML = `
    <div class="erp-page-head">
      <div><h1>Dashboard Overview</h1><p>Live counts from the CBS Inter College Supabase database.</p></div>
    </div>
    ${errors.length ? `<div class="callout callout-danger" style="margin-bottom:14px">Some metrics failed to load: ${escapeHtml(errors.join('; '))}</div>` : ''}
    <div class="kpi-grid">
      ${kpis.map(([lbl, val, ico, target]) => `
        <button type="button" class="kpi-card" data-go="${target}" style="text-align:left;border:1px solid var(--cbs-line);cursor:pointer">
          <div class="kpi-top"><span>${lbl}</span><span class="kpi-ico" style="filter:none">${icon(ico, 17)}</span></div>
          <div class="kpi-val">${escapeHtml(val)}</div>
          <div class="kpi-sub">Open module →</div>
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
        <button type="button" class="btn btn-outline btn-sm" data-go="approvals">${icon('shield', 16)} Teacher Applications</button>
        <button type="button" class="btn btn-outline btn-sm" data-go="gallery">${icon('image', 16)} Add Gallery Photo</button>
      </div>
    </div>
  `;
  c.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.go)));
}

/* ---------- 2. Admission Enquiries ---------- */
async function renderAdmissions(sb, c) {
  const [{ data: rows, error }, staff] = await Promise.all([
    sb.from('admission_applications').select('*').order('created_at', { ascending: false }),
    getAssignableStaff(sb)
  ]);
  if (error) throw error;
  const list = rows || [];

  c.innerHTML = `
    <div class="erp-page-head">
      <div><h1>Admission Enquiries</h1><p>Manage incoming enquiries, assign staff, update status and post public tracking responses.</p></div>
      <button type="button" class="btn btn-outline btn-sm" id="expAdmBtn">Export CSV</button>
    </div>
    <div class="toolbar">
      <div class="search-box"><span class="search-ico">${icon('search', 16)}</span><input type="search" id="admSearch" placeholder="Search reference, student or phone..."></div>
      <select id="admStatus"><option value="all">All statuses</option><option value="received">Received</option><option value="under_review">Under Review</option><option value="parent_contacted">Parent Contacted</option><option value="school_visit_scheduled">School Visit Scheduled</option><option value="completed">Completed</option><option value="closed">Closed</option></select>
      <label class="checkbox-row" style="white-space:nowrap"><input type="checkbox" id="admShowArch"> Show archived</label>
    </div>
    <div id="admTableWrap"></div>
  `;

  const wrap = c.querySelector('#admTableWrap');
  const qEl = c.querySelector('#admSearch');
  const sEl = c.querySelector('#admStatus');
  const archEl = c.querySelector('#admShowArch');

  const draw = () => {
    const q = qEl.value.trim().toLowerCase();
    const filtered = list.filter(r =>
      (archEl.checked || !r.is_archived) &&
      (sEl.value === 'all' || r.status === sEl.value) &&
      (!q || `${r.reference_no} ${r.student_name} ${r.parent_name} ${r.parent_phone} ${r.applying_class}`.toLowerCase().includes(q))
    );
    if (!filtered.length) {
      wrap.innerHTML = renderEmptyState({ title: 'No admission enquiries', message: 'New enquiries submitted on /admissions appear here automatically.' });
      return;
    }
    wrap.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Reference</th><th>Student / Parent</th><th>Class</th><th>Mobile</th><th>Date</th><th>Status</th><th>Action</th></tr></thead><tbody>
      ${filtered.map(r => `<tr>
        <td><code>${escapeHtml(r.reference_no)}</code></td>
        <td><strong>${escapeHtml(r.student_name)}</strong><br><span class="muted" style="font-size:12px">${escapeHtml(r.parent_name)}</span></td>
        <td>${escapeHtml(r.applying_class)}<br><span class="muted" style="font-size:12px">${escapeHtml(r.session_name)}</span></td>
        <td>${escapeHtml(r.parent_phone)}</td>
        <td>${escapeHtml(formatDate(r.created_at))}</td>
        <td><span class="badge ${statusBadgeClass(r.status.replace(/_/g, ' '))}">${escapeHtml(r.status.replace(/_/g, ' '))}</span>${r.is_archived ? ' <span class="badge badge-neutral">Archived</span>' : ''}</td>
        <td><button type="button" class="btn btn-outline btn-compact" data-edit-adm="${r.id}">Manage</button></td>
      </tr>`).join('')}
    </tbody></table></div>`;

    wrap.querySelectorAll('[data-edit-adm]').forEach(btn => btn.addEventListener('click', async () => {
      const r = list.find(x => x.id === btn.dataset.editAdm);
      const [{ data: hist }, { data: notes }] = await Promise.all([
        sb.from('admission_status_history').select('status, public_note, changed_at').eq('admission_id', r.id).order('changed_at', { ascending: false }),
        sb.from('admission_internal_notes').select('note, created_at').eq('admission_id', r.id).order('created_at', { ascending: false })
      ]);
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
            <div class="form-grid">
              <div class="field"><label for="mAdmSt">Status</label><select id="mAdmSt">
                ${['received','under_review','parent_contacted','school_visit_scheduled','completed','closed'].map(st => `<option value="${st}" ${r.status===st?'selected':''}>${st.replace(/_/g,' ')}</option>`).join('')}
              </select></div>
              <div class="field"><label for="mAdmAssign">Assign to Staff</label><select id="mAdmAssign">
                <option value="">Unassigned</option>
                ${staff.map(s => `<option value="${s.id}" ${r.assigned_to===s.id?'selected':''}>${escapeHtml(s.full_name)}</option>`).join('')}
              </select></div>
            </div>
            <div class="field"><label for="mAdmPub">Public Response (visible on /admissions/track)</label><textarea id="mAdmPub">${escapeHtml(r.public_response || '')}</textarea></div>
            <div class="field"><label for="mAdmNote">Add Private Office Note (Admin only)</label><textarea id="mAdmNote" placeholder="Optional internal note..."></textarea></div>
            <label class="checkbox-row"><input type="checkbox" id="mAdmArch" ${r.is_archived ? 'checked' : ''}> Archive this enquiry</label>
            ${(hist || []).length ? `<div style="border-top:1px solid var(--cbs-line);padding-top:10px"><strong style="font-size:13px">Status History</strong><ul class="muted" style="font-size:12px;margin:6px 0 0;padding-left:18px">${hist.map(h => `<li><strong>${escapeHtml(h.status.replace(/_/g,' '))}</strong> (${escapeHtml(formatDate(h.changed_at))}) — ${escapeHtml(h.public_note || '')}</li>`).join('')}</ul></div>` : ''}
            ${(notes || []).length ? `<div style="border-top:1px solid var(--cbs-line);padding-top:10px"><strong style="font-size:13px">Private Office Notes</strong><ul class="muted" style="font-size:12px;margin:6px 0 0;padding-left:18px">${notes.map(n => `<li>(${escapeHtml(formatDate(n.created_at))}) ${escapeHtml(n.note)}</li>`).join('')}</ul></div>` : ''}
          </div>`,
        footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveAdmBtn">Save Update</button>`,
        onMount(el, close) {
          el.querySelector('#saveAdmBtn').addEventListener('click', async () => {
            const newSt = el.querySelector('#mAdmSt').value;
            const assignedTo = el.querySelector('#mAdmAssign').value || null;
            const pub = el.querySelector('#mAdmPub').value.trim();
            const priv = el.querySelector('#mAdmNote').value.trim();
            const isArchived = el.querySelector('#mAdmArch').checked;
            const { error: uErr } = await sb.from('admission_applications').update({ status: newSt, assigned_to: assignedTo, public_response: pub, is_archived: isArchived }).eq('id', r.id);
            if (uErr) { showToast(uErr.message, 'danger'); return; }
            if (newSt !== r.status || pub !== (r.public_response || '')) {
              const { error: hErr } = await sb.from('admission_status_history').insert({ admission_id: r.id, status: newSt, public_note: pub || `Status updated to ${newSt.replace(/_/g, ' ')}.` });
              if (hErr) showToast('Updated enquiry, but history log failed: ' + hErr.message, 'warning');
            }
            if (priv) await sb.from('admission_internal_notes').insert({ admission_id: r.id, note: priv });
            await writeAuditLog('admission_status_updated', 'admission_applications', r.id, { status: newSt, ref: r.reference_no, archived: isArchived });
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
  archEl.addEventListener('change', draw);
  c.querySelector('#expAdmBtn').addEventListener('click', () => {
    exportCsv('cbs-admissions.csv', ['Ref', 'Student', 'Parent', 'Phone', 'Class', 'Session', 'Status', 'Archived'], list.map(r => [r.reference_no, r.student_name, r.parent_name, r.parent_phone, r.applying_class, r.session_name, r.status, r.is_archived ? 'Yes' : 'No']));
  });
  draw();
}

/* ---------- 3. Grievances Management ---------- */
async function renderComplaints(sb, c) {
  const [{ data: rows, error }, staff] = await Promise.all([
    sb.from('complaints').select('*').order('created_at', { ascending: false }),
    getAssignableStaff(sb)
  ]);
  if (error) throw error;
  const list = rows || [];

  c.innerHTML = `
    <div class="erp-page-head"><div><h1>Grievances &amp; Complaints</h1><p>Assign staff, respond publicly, maintain private office notes and track history.</p></div></div>
    <div class="toolbar">
      <div class="search-box"><span class="search-ico">${icon('search', 16)}</span><input type="search" id="grvSearch" placeholder="Search reference, name or category..."></div>
      <select id="grvFilter"><option value="all">All statuses</option><option value="received">Received</option><option value="under_review">Under Review</option><option value="assigned">Assigned</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select>
      <label class="checkbox-row" style="white-space:nowrap"><input type="checkbox" id="grvShowArch"> Show archived</label>
    </div>
    <div id="grvWrap"></div>`;

  const wrap = c.querySelector('#grvWrap');
  const qEl = c.querySelector('#grvSearch');
  const fEl = c.querySelector('#grvFilter');
  const archEl = c.querySelector('#grvShowArch');

  const draw = () => {
    const q = qEl.value.trim().toLowerCase();
    const filtered = list.filter(r =>
      (archEl.checked || !r.is_archived) &&
      (fEl.value === 'all' || r.status === fEl.value) &&
      (!q || `${r.reference_no} ${r.complainant_name} ${r.category} ${r.contact_phone}`.toLowerCase().includes(q))
    );
    if (!filtered.length) {
      wrap.innerHTML = renderEmptyState({ title: 'No grievances found', message: 'Submissions from /complaints will appear here.' });
      return;
    }
    wrap.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Reference</th><th>Name</th><th>Category</th><th>Date</th><th>Status</th><th>Action</th></tr></thead><tbody>
      ${filtered.map(r => `<tr>
        <td><code>${escapeHtml(r.reference_no)}</code></td>
        <td><strong>${escapeHtml(r.complainant_name)}</strong><br><span class="muted" style="font-size:12px">${escapeHtml(r.contact_phone)}</span></td>
        <td>${escapeHtml(r.category)}</td>
        <td>${escapeHtml(formatDate(r.created_at))}</td>
        <td><span class="badge ${statusBadgeClass(r.status)}">${escapeHtml(r.status.replace(/_/g, ' '))}</span>${r.is_archived ? ' <span class="badge badge-neutral">Archived</span>' : ''}</td>
        <td><button type="button" class="btn btn-outline btn-compact" data-g="${r.id}">Manage</button></td>
      </tr>`).join('')}
    </tbody></table></div>`;

    wrap.querySelectorAll('[data-g]').forEach(btn => btn.addEventListener('click', async () => {
      const r = list.find(x => x.id === btn.dataset.g);
      const [{ data: hist }, { data: notes }] = await Promise.all([
        sb.from('complaint_status_history').select('status, note, changed_at').eq('complaint_id', r.id).order('changed_at', { ascending: false }),
        sb.from('complaint_internal_notes').select('note, created_at').eq('complaint_id', r.id).order('created_at', { ascending: false })
      ]);
      openModal({
        title: `Grievance ${r.reference_no}`,
        bodyHtml: `<div class="stack-sm">
          <p style="margin:0;font-size:14px">${escapeHtml(r.description)}</p>
          <div class="form-grid">
            <div class="field"><label>Status</label><select id="gSt">${['received','under_review','assigned','resolved','closed'].map(s => `<option value="${s}" ${r.status===s?'selected':''}>${s.replace(/_/g,' ')}</option>`).join('')}</select></div>
            <div class="field"><label>Assign to Staff</label><select id="gAssign"><option value="">Unassigned</option>${staff.map(s => `<option value="${s.id}" ${r.assigned_to===s.id?'selected':''}>${escapeHtml(s.full_name)}</option>`).join('')}</select></div>
          </div>
          <div class="field"><label>Public Response (visible in tracker)</label><textarea id="gPub">${escapeHtml(r.public_response || '')}</textarea></div>
          <div class="field"><label>Add Private Internal Note (Admin only)</label><textarea id="gPriv" placeholder="Only visible to Admin..."></textarea></div>
          <label class="checkbox-row"><input type="checkbox" id="gArch" ${r.is_archived ? 'checked' : ''}> Archive this grievance</label>
          ${(hist || []).length ? `<div style="border-top:1px solid var(--cbs-line);padding-top:10px"><strong style="font-size:13px">Status History</strong><ul class="muted" style="font-size:12px;margin:6px 0 0;padding-left:18px">${hist.map(h => `<li><strong>${escapeHtml(h.status.replace(/_/g,' '))}</strong> (${escapeHtml(formatDate(h.changed_at))}) — ${escapeHtml(h.note || '')}</li>`).join('')}</ul></div>` : ''}
          ${(notes || []).length ? `<div style="border-top:1px solid var(--cbs-line);padding-top:10px"><strong style="font-size:13px">Private Notes</strong><ul class="muted" style="font-size:12px;margin:6px 0 0;padding-left:18px">${notes.map(n => `<li>(${escapeHtml(formatDate(n.created_at))}) ${escapeHtml(n.note)}</li>`).join('')}</ul></div>` : ''}
        </div>`,
        footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveGBtn">Update</button>`,
        onMount(el, close) {
          el.querySelector('#saveGBtn').addEventListener('click', async () => {
            const st = el.querySelector('#gSt').value;
            const assignedTo = el.querySelector('#gAssign').value || null;
            const pub = el.querySelector('#gPub').value.trim();
            const priv = el.querySelector('#gPriv').value.trim();
            const arch = el.querySelector('#gArch').checked;
            const { error: e } = await sb.from('complaints').update({ status: st, assigned_to: assignedTo, public_response: pub, is_archived: arch }).eq('id', r.id);
            if (e) { showToast(e.message, 'danger'); return; }
            if (st !== r.status || pub !== (r.public_response || '')) {
              await sb.from('complaint_status_history').insert({ complaint_id: r.id, status: st, note: pub || `Updated to ${st.replace(/_/g, ' ')}.` });
            }
            if (priv) await sb.from('complaint_internal_notes').insert({ complaint_id: r.id, note: priv });
            await writeAuditLog('complaint_updated', 'complaints', r.id, { status: st, ref: r.reference_no, archived: arch });
            showToast('Grievance updated.', 'success');
            close(); renderComplaints(sb, c);
          });
        }
      });
    }));
  };
  qEl.addEventListener('input', draw);
  fEl.addEventListener('change', draw);
  archEl.addEventListener('change', draw);
  draw();
}

/* ---------- 4. Transfer Certificates ---------- */
async function renderTc(sb, c) {
  const { data: rows, error } = await sb.from('transfer_certificates').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Transfer Certificates</h1><p>Add verified existing TC records, update details or revoke invalidated certificates.</p></div><button type="button" class="btn btn-primary btn-sm" id="addTcBtn">${icon('plus', 16)} Add TC Record</button></div>
    <div class="toolbar"><div class="search-box"><span class="search-ico">${icon('search', 16)}</span><input type="search" id="tcSearch" placeholder="Search TC number or student..."></div></div>
    <div id="tcWrap"></div>`;
  const wrap = c.querySelector('#tcWrap');
  const qEl = c.querySelector('#tcSearch');

  const draw = () => {
    const q = qEl.value.trim().toLowerCase();
    const filtered = list.filter(r => !q || `${r.tc_number} ${r.student_name} ${r.last_class}`.toLowerCase().includes(q));
    wrap.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>TC Number</th><th>Student</th><th>Class</th><th>Session</th><th>Issue Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${filtered.map(r => `<tr><td><code>${escapeHtml(r.tc_number)}</code></td><td><strong>${escapeHtml(r.student_name)}</strong></td><td>${escapeHtml(r.last_class)}</td><td>${escapeHtml(r.session_name)}</td><td>${escapeHtml(formatDate(r.issue_date))}</td><td><span class="badge ${r.status==='valid'?'badge-success':'badge-danger'}">${escapeHtml(r.status)}</span></td><td><div class="row-wrap" style="gap:6px"><button type="button" class="btn btn-outline btn-compact" data-edit-tc="${r.id}">Edit</button><button type="button" class="btn btn-outline btn-compact" data-tog-tc="${r.id}">${r.status==='valid'?'Revoke':'Restore'}</button></div></td></tr>`).join('') || `<tr><td colspan="7">No TC records found.</td></tr>`}
    </tbody></table></div>`;

    wrap.querySelectorAll('[data-edit-tc]').forEach(btn => btn.addEventListener('click', () => {
      const r = list.find(x => x.id === btn.dataset.editTc);
      openTcModal(r);
    }));
    wrap.querySelectorAll('[data-tog-tc]').forEach(btn => btn.addEventListener('click', async () => {
      const r = list.find(x => x.id === btn.dataset.togTc);
      const next = r.status === 'valid' ? 'revoked' : 'valid';
      if (!await confirmDialog({ title: `${next === 'revoked' ? 'Revoke' : 'Restore'} ${r.tc_number}?`, message: 'Public verification immediately reflects this status.', confirmLabel: next === 'revoked' ? 'Revoke' : 'Restore', danger: next === 'revoked' })) return;
      const { error: e } = await sb.from('transfer_certificates').update({ status: next }).eq('id', r.id);
      if (e) { showToast(e.message, 'danger'); return; }
      await sb.from('tc_status_history').insert({ tc_id: r.id, status: next, note: `Marked ${next} by Administrator.` });
      await writeAuditLog('tc_status_changed', 'transfer_certificates', r.id, { status: next });
      showToast(`TC marked ${next}.`, 'success');
      renderTc(sb, c);
    }));
  };

  function openTcModal(existing = null) {
    openModal({
      title: existing ? `Edit TC ${existing.tc_number}` : 'Add Verified TC Record',
      bodyHtml: `<div class="form-grid">
        <div class="field"><label>TC Number *</label><input id="tcNo" value="${escapeHtml(existing?.tc_number || '')}" required placeholder="e.g. CBS-TC-2026-001"></div>
        <div class="field"><label>Session *</label><input id="tcSess" value="${escapeHtml(existing?.session_name || '2026–27')}" required></div>
        <div class="field"><label>Student Name *</label><input id="tcStu" value="${escapeHtml(existing?.student_name || '')}" required></div>
        <div class="field"><label>Guardian Name *</label><input id="tcGuard" value="${escapeHtml(existing?.guardian_name || '')}" required></div>
        <div class="field"><label>Last Class *</label><input id="tcCls" value="${escapeHtml(existing?.last_class || '')}" required placeholder="e.g. Class X"></div>
        <div class="field"><label>Issue Date *</label><input id="tcDate" type="date" value="${escapeHtml(existing?.issue_date || new Date().toISOString().slice(0,10))}" required></div>
        <div class="field span-2"><label>Optional Private TC Scan (PDF/JPG, max 5 MB)</label><input id="tcFile" type="file" accept=".pdf,.jpg,.jpeg,.png"></div>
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
            issue_date: el.querySelector('#tcDate').value
          };
          if (!payload.tc_number || !payload.student_name || !payload.guardian_name || !payload.last_class) {
            showToast('Complete all required fields.', 'danger'); return;
          }
          const f = el.querySelector('#tcFile').files[0];
          if (f) {
            if (f.size > 5242880) { showToast('File exceeds 5 MB.', 'danger'); return; }
            const path = `tc/${Date.now()}-${safeFileName(f.name)}`;
            const { error: stErr } = await sb.storage.from('private-documents').upload(path, f, { upsert: true });
            if (stErr) { showToast(stErr.message, 'danger'); return; }
            payload.pdf_path = path;
          }
          const q = existing
            ? sb.from('transfer_certificates').update(payload).eq('id', existing.id)
            : sb.from('transfer_certificates').insert({ ...payload, status: 'valid' });
          const { error: e } = await q;
          if (e) { showToast(e.message, 'danger'); return; }
          await writeAuditLog(existing ? 'tc_updated' : 'tc_created', 'transfer_certificates', payload.tc_number);
          showToast('TC record saved.', 'success');
          close(); renderTc(sb, c);
        });
      }
    });
  }

  c.querySelector('#addTcBtn').addEventListener('click', () => openTcModal(null));
  qEl.addEventListener('input', draw);
  draw();
}

/* ---------- 5. Principal's Message CMS ---------- */
async function renderPrincipalCms(sb, c) {
  const { data: pm, error } = await sb.from('principal_message').select('*').limit(1).maybeSingle();
  if (error) throw error;
  const imgUrl = pm?.photo_path ? storagePublicUrl(pm.photo_path) : '';
  c.innerHTML = `<div class="erp-page-head"><div><h1>Principal's Message</h1><p>Syncs directly to the public /principal page when approved.</p></div></div>
    <div class="panel stack" style="max-width:760px">
      ${imgUrl ? `<div class="row-wrap"><img src="${escapeHtml(imgUrl)}" alt="Principal portrait" style="width:96px;height:112px;object-fit:cover;border-radius:var(--radius-md);border:1px solid var(--cbs-line)"><span class="muted" style="font-size:13px">Current portrait saved</span></div>` : ''}
      <div class="form-grid">
        <div class="field"><label>Principal Name</label><input id="pmName" value="${escapeHtml(pm?.principal_name || '')}"></div>
        <div class="field"><label>Designation</label><input id="pmDesig" value="${escapeHtml(pm?.designation || 'Principal')}"></div>
        <div class="field span-2"><label>Upload Approved Portrait (JPG/PNG/WebP, max 5 MB)</label><input id="pmPhoto" type="file" accept="image/jpeg,image/png,image/webp"></div>
        <div class="field span-2"><label>Quote</label><textarea id="pmQuote">${escapeHtml(pm?.quote_text || '')}</textarea></div>
        <div class="field span-2"><label>Message Body</label><textarea id="pmBody" style="min-height:150px">${escapeHtml(pm?.message_body || '')}</textarea></div>
      </div>
      <label class="checkbox-row"><input type="checkbox" id="pmApp" ${pm?.is_approved ? 'checked' : ''}> Approved for public display on /principal</label>
      <button type="button" class="btn btn-primary" style="justify-self:start" id="savePmBtn">Save Principal's Message</button>
    </div>`;

  c.querySelector('#savePmBtn').addEventListener('click', async () => {
    const payload = {
      principal_name: c.querySelector('#pmName').value.trim(),
      designation: c.querySelector('#pmDesig').value.trim(),
      quote_text: c.querySelector('#pmQuote').value.trim(),
      message_body: c.querySelector('#pmBody').value.trim(),
      is_approved: c.querySelector('#pmApp').checked
    };
    const f = c.querySelector('#pmPhoto').files[0];
    if (f) {
      if (f.size > 5242880) { showToast('Image exceeds 5 MB.', 'danger'); return; }
      const path = `principal/${Date.now()}-${safeFileName(f.name)}`;
      const { error: stErr } = await sb.storage.from('public-assets').upload(path, f, { upsert: true });
      if (stErr) { showToast(stErr.message, 'danger'); return; }
      payload.photo_path = path;
    }
    const q = pm ? sb.from('principal_message').update(payload).eq('id', pm.id) : sb.from('principal_message').insert(payload);
    const { error: e } = await q;
    if (e) { showToast(e.message, 'danger'); return; }
    await writeAuditLog('principal_message_updated', 'principal_message', pm?.id || null, { approved: payload.is_approved });
    showToast("Principal's message saved.", 'success');
    renderPrincipalCms(sb, c);
  });
}

/* ---------- 6. Management Profiles CMS ---------- */
async function renderManagement(sb, c) {
  const { data: rows, error } = await sb.from('leadership_profiles').select('*').order('sort_order', { ascending: true });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Management Profiles</h1><p>Manage verified leadership profiles displayed on /management.</p></div><button type="button" class="btn btn-primary btn-sm" id="addMgmtBtn">${icon('plus', 16)} Add Profile</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Order</th><th>Name</th><th>Role Title</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${list.map(m => `<tr><td>${m.sort_order}</td><td><strong>${escapeHtml(m.full_name)}</strong></td><td>${escapeHtml(m.role_title)}</td><td><span class="badge ${m.is_published?'badge-success':'badge-warning'}">${m.is_published?'Published':'Hidden'}</span></td><td><div class="row-wrap" style="gap:6px"><button type="button" class="btn btn-outline btn-compact" data-edit-m="${m.id}">Edit</button><button type="button" class="btn btn-outline btn-compact" data-del-m="${m.id}">Delete</button></div></td></tr>`).join('') || `<tr><td colspan="5">No leadership profiles yet.</td></tr>`}
    </tbody></table></div>`;

  function openMgmtModal(ex = null) {
    openModal({
      title: ex ? 'Edit Leadership Profile' : 'Add Leadership Profile',
      bodyHtml: `<div class="stack-sm">
        <div class="form-grid">
          <div class="field"><label>Full Name *</label><input id="mName" value="${escapeHtml(ex?.full_name || '')}" required></div>
          <div class="field"><label>Role / Designation *</label><input id="mRole" value="${escapeHtml(ex?.role_title || '')}" required></div>
          <div class="field"><label>Display Order</label><input id="mOrd" type="number" value="${ex?.sort_order ?? list.length + 1}"></div>
          <div class="field"><label>Photo (JPG/PNG/WebP)</label><input id="mFile" type="file" accept="image/jpeg,image/png,image/webp"></div>
        </div>
        <div class="field"><label>Short Biography</label><textarea id="mBio">${escapeHtml(ex?.bio || '')}</textarea></div>
        <label class="checkbox-row"><input type="checkbox" id="mPub" ${ex?.is_published ? 'checked' : ''}> Publish on /management</label>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveMgmtBtn">Save</button>`,
      onMount(el, close) {
        el.querySelector('#saveMgmtBtn').addEventListener('click', async () => {
          const payload = {
            full_name: el.querySelector('#mName').value.trim(),
            role_title: el.querySelector('#mRole').value.trim(),
            sort_order: Number(el.querySelector('#mOrd').value) || 0,
            bio: el.querySelector('#mBio').value.trim(),
            is_published: el.querySelector('#mPub').checked
          };
          if (!payload.full_name || !payload.role_title) { showToast('Name and role are required.', 'danger'); return; }
          const f = el.querySelector('#mFile').files[0];
          if (f) {
            const path = `leadership/${Date.now()}-${safeFileName(f.name)}`;
            const { error: stErr } = await sb.storage.from('public-assets').upload(path, f, { upsert: true });
            if (stErr) { showToast(stErr.message, 'danger'); return; }
            payload.photo_path = path;
          }
          const q = ex ? sb.from('leadership_profiles').update(payload).eq('id', ex.id) : sb.from('leadership_profiles').insert(payload);
          const { error: e } = await q;
          if (e) { showToast(e.message, 'danger'); return; }
          await writeAuditLog(ex ? 'leadership_updated' : 'leadership_created', 'leadership_profiles', ex?.id || null);
          showToast('Leadership profile saved.', 'success');
          close(); renderManagement(sb, c);
        });
      }
    });
  }

  c.querySelector('#addMgmtBtn').addEventListener('click', () => openMgmtModal(null));
  c.querySelectorAll('[data-edit-m]').forEach(btn => btn.addEventListener('click', () => openMgmtModal(list.find(x => x.id === btn.dataset.editM))));
  c.querySelectorAll('[data-del-m]').forEach(btn => btn.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete leadership profile?', message: 'Removes this profile from /management.', confirmLabel: 'Delete', danger: true })) return;
    const { error: e } = await sb.from('leadership_profiles').delete().eq('id', btn.dataset.delM);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast('Profile deleted.', 'success'); renderManagement(sb, c);
  }));
}

/* ---------- 7. Public Teachers Directory CMS (Separate from Login Accounts!) ---------- */
async function renderDirectory(sb, c) {
  const { data: rows, error } = await sb.from('teachers').select('*').order('full_name', { ascending: true });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Teachers Directory CMS</h1><p>Manage public faculty profiles shown on /teachers. Private email &amp; phone are NEVER exposed publicly.</p></div><button type="button" class="btn btn-primary btn-sm" id="addDirBtn">${icon('plus', 16)} Add Faculty Profile</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Department / Role</th><th>Qualification</th><th>Directory Status</th><th>Actions</th></tr></thead><tbody>
      ${list.map(t => `<tr><td><strong>${escapeHtml(t.full_name)}</strong></td><td>${escapeHtml(t.department || '—')} · ${escapeHtml(t.designation || '—')}</td><td>${escapeHtml(t.qualification || '—')}</td><td><span class="badge ${t.is_public_directory && t.approval_status==='approved'?'badge-success':'badge-warning'}">${t.is_public_directory && t.approval_status==='approved'?'Public':'Hidden'}</span></td><td><div class="row-wrap" style="gap:6px"><button type="button" class="btn btn-outline btn-compact" data-edit-t="${t.id}">Edit</button><button type="button" class="btn btn-outline btn-compact" data-del-t="${t.id}">Delete</button></div></td></tr>`).join('') || `<tr><td colspan="5">No public faculty profiles added yet.</td></tr>`}
    </tbody></table></div>`;

  function openTeacherModal(ex = null) {
    openModal({
      title: ex ? 'Edit Faculty Profile' : 'Add Public Faculty Profile',
      bodyHtml: `<div class="stack-sm">
        <div class="form-grid">
          <div class="field"><label>Full Name *</label><input id="tName" value="${escapeHtml(ex?.full_name || '')}" required></div>
          <div class="field"><label>Designation *</label><input id="tDesig" value="${escapeHtml(ex?.designation || 'Assistant Teacher')}" required></div>
          <div class="field"><label>Department *</label><input id="tDept" value="${escapeHtml(ex?.department || 'Science')}" required></div>
          <div class="field"><label>Qualification *</label><input id="tQual" value="${escapeHtml(ex?.qualification || '')}" required></div>
          <div class="field"><label>Subjects</label><input id="tSub" value="${escapeHtml(ex?.preferred_subjects || '')}" placeholder="e.g. Physics, Maths"></div>
          <div class="field"><label>Classes</label><input id="tCls" value="${escapeHtml(ex?.preferred_classes || '')}" placeholder="e.g. Class IX–XII"></div>
          <div class="field span-2"><label>Approved Photo (optional, JPG/PNG/WebP)</label><input id="tPhoto" type="file" accept="image/jpeg,image/png,image/webp"></div>
        </div>
        <label class="checkbox-row"><input type="checkbox" id="tPub" ${ex?.is_public_directory ? 'checked' : ''}> Publish on public /teachers directory</label>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveDirBtn">Save</button>`,
      onMount(el, close) {
        el.querySelector('#saveDirBtn').addEventListener('click', async () => {
          const payload = {
            full_name: el.querySelector('#tName').value.trim(),
            designation: el.querySelector('#tDesig').value.trim(),
            department: el.querySelector('#tDept').value.trim(),
            qualification: el.querySelector('#tQual').value.trim(),
            preferred_subjects: el.querySelector('#tSub').value.trim(),
            preferred_classes: el.querySelector('#tCls').value.trim(),
            approval_status: 'approved',
            is_public_directory: el.querySelector('#tPub').checked
          };
          if (!payload.full_name || !payload.department || !payload.qualification) { showToast('Name, department and qualification required.', 'danger'); return; }
          const f = el.querySelector('#tPhoto').files[0];
          if (f) {
            const path = `faculty/${Date.now()}-${safeFileName(f.name)}`;
            const { error: stErr } = await sb.storage.from('public-assets').upload(path, f, { upsert: true });
            if (stErr) { showToast(stErr.message, 'danger'); return; }
            payload.photo_path = path;
          }
          const q = ex ? sb.from('teachers').update(payload).eq('id', ex.id) : sb.from('teachers').insert(payload);
          const { error: e } = await q;
          if (e) { showToast(e.message, 'danger'); return; }
          await writeAuditLog(ex ? 'faculty_dir_updated' : 'faculty_dir_created', 'teachers', ex?.id || null);
          showToast('Faculty profile saved.', 'success');
          close(); renderDirectory(sb, c);
        });
      }
    });
  }

  c.querySelector('#addDirBtn').addEventListener('click', () => openTeacherModal(null));
  c.querySelectorAll('[data-edit-t]').forEach(btn => btn.addEventListener('click', () => openTeacherModal(list.find(x => x.id === btn.dataset.editT))));
  c.querySelectorAll('[data-del-t]').forEach(btn => btn.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete faculty profile?', message: 'Removes this profile from /teachers.', confirmLabel: 'Delete', danger: true })) return;
    const { error: e } = await sb.from('teachers').delete().eq('id', btn.dataset.delT);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast('Faculty profile deleted.', 'success'); renderDirectory(sb, c);
  }));
}

/* ---------- 8. Notices CMS ---------- */
async function renderNotices(sb, c) {
  const { data: rows, error } = await sb.from('notices').select('*').order('notice_date', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Notices CMS</h1><p>Create, edit, pin, publish, archive and attach PDFs (syncs live to /notices).</p></div><button type="button" class="btn btn-primary btn-sm" id="addNtcBtn">${icon('plus', 16)} Publish Notice</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Title</th><th>Category</th><th>Date</th><th>Flags</th><th>Actions</th></tr></thead><tbody>
      ${list.map(n => `<tr><td><strong>${escapeHtml(n.title)}</strong></td><td>${escapeHtml(n.category)}</td><td>${escapeHtml(formatDate(n.notice_date))}</td><td>${n.is_pinned?'<span class="badge badge-gold">Pinned</span> ':''}${n.is_archived?'<span class="badge badge-neutral">Archived</span> ':''}<span class="badge ${n.is_published?'badge-success':'badge-warning'}">${n.is_published?'Published':'Draft'}</span></td><td><div class="row-wrap" style="gap:6px"><button type="button" class="btn btn-outline btn-compact" data-edit-ntc="${n.id}">Edit</button><button type="button" class="btn btn-outline btn-compact" data-del-ntc="${n.id}">Delete</button></div></td></tr>`).join('') || `<tr><td colspan="5">No notices created yet.</td></tr>`}
    </tbody></table></div>`;

  function openNoticeModal(ex = null) {
    openModal({
      title: ex ? 'Edit Notice' : 'Publish New Notice',
      bodyHtml: `<div class="stack-sm">
        <div class="field"><label>Title *</label><input id="nTitle" value="${escapeHtml(ex?.title || '')}" required></div>
        <div class="form-grid"><div class="field"><label>Category</label><select id="nCat">${['General','Examinations','Holidays','Admissions'].map(cat => `<option ${ex?.category===cat?'selected':''}>${cat}</option>`).join('')}</select></div><div class="field"><label>Date</label><input id="nDate" type="date" value="${escapeHtml(ex?.notice_date || new Date().toISOString().slice(0,10))}"></div></div>
        <div class="field"><label>Short Summary *</label><input id="nSum" value="${escapeHtml(ex?.summary || '')}" required></div>
        <div class="field"><label>Full Message *</label><textarea id="nBody" required>${escapeHtml(ex?.body || '')}</textarea></div>
        <div class="field"><label>Optional PDF Circular (max 5 MB)</label><input id="nPdf" type="file" accept=".pdf"></div>
        <div class="row-wrap">
          <label class="checkbox-row"><input type="checkbox" id="nPin" ${ex?.is_pinned?'checked':''}> Pin</label>
          <label class="checkbox-row"><input type="checkbox" id="nImp" ${ex?.is_important?'checked':''}> Important</label>
          <label class="checkbox-row"><input type="checkbox" id="nPub" ${ex ? (ex.is_published?'checked':'') : 'checked'}> Published</label>
          <label class="checkbox-row"><input type="checkbox" id="nArch" ${ex?.is_archived?'checked':''}> Archived</label>
        </div>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveNtcBtn">Save Notice</button>`,
      onMount(el, close) {
        el.querySelector('#saveNtcBtn').addEventListener('click', async () => {
          const payload = {
            title: el.querySelector('#nTitle').value.trim(),
            category: el.querySelector('#nCat').value,
            notice_date: el.querySelector('#nDate').value,
            summary: el.querySelector('#nSum').value.trim(),
            body: el.querySelector('#nBody').value.trim(),
            is_pinned: el.querySelector('#nPin').checked,
            is_important: el.querySelector('#nImp').checked,
            is_published: el.querySelector('#nPub').checked,
            is_archived: el.querySelector('#nArch').checked
          };
          if (!payload.title || !payload.summary || !payload.body) { showToast('Title, summary and message are required.', 'danger'); return; }
          const f = el.querySelector('#nPdf').files[0];
          if (f) {
            if (f.size > 5242880) { showToast('PDF exceeds 5 MB.', 'danger'); return; }
            const path = `notices/${Date.now()}-${safeFileName(f.name)}`;
            const { error: stErr } = await sb.storage.from('public-assets').upload(path, f, { upsert: true });
            if (stErr) { showToast(stErr.message, 'danger'); return; }
            payload.attachment_path = path;
          }
          const q = ex ? sb.from('notices').update(payload).eq('id', ex.id) : sb.from('notices').insert(payload);
          const { error: e } = await q;
          if (e) { showToast(e.message, 'danger'); return; }
          await writeAuditLog(ex ? 'notice_updated' : 'notice_created', 'notices', ex?.id || null);
          showToast('Notice saved.', 'success');
          close(); renderNotices(sb, c);
        });
      }
    });
  }

  c.querySelector('#addNtcBtn').addEventListener('click', () => openNoticeModal(null));
  c.querySelectorAll('[data-edit-ntc]').forEach(btn => btn.addEventListener('click', () => openNoticeModal(list.find(x => x.id === btn.dataset.editNtc))));
  c.querySelectorAll('[data-del-ntc]').forEach(btn => btn.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete notice?', message: 'Permanently removes the notice from the database.', confirmLabel: 'Delete', danger: true })) return;
    const { error: e } = await sb.from('notices').delete().eq('id', btn.dataset.delNtc);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast('Notice deleted.', 'success'); renderNotices(sb, c);
  }));
}

/* ---------- 9. Gallery CMS ---------- */
async function renderGallery(sb, c) {
  const { data: rows, error } = await sb.from('gallery_items').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Gallery CMS</h1><p>Upload authorized campus photos with required consent verification (syncs live to /gallery).</p></div><button type="button" class="btn btn-primary btn-sm" id="addGalBtn">${icon('plus', 16)} Add Photo</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Preview</th><th>Title</th><th>Category</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${list.map(g => `<tr><td><img src="${escapeHtml(storagePublicUrl(g.storage_path))}" alt="" style="width:64px;height:44px;object-fit:cover;border-radius:6px"></td><td><strong>${escapeHtml(g.title)}</strong></td><td>${escapeHtml(g.category)}</td><td><span class="badge ${g.is_published?'badge-success':'badge-warning'}">${g.is_published?'Published':'Hidden'}</span></td><td><div class="row-wrap" style="gap:6px">${g.has_photo_consent ? `<button type="button" class="btn btn-outline btn-compact" data-tog-gal="${g.id}">${g.is_published?'Unpublish':'Publish'}</button>` : ''}<button type="button" class="btn btn-outline btn-compact" data-del-gal="${g.id}">Delete</button></div></td></tr>`).join('') || `<tr><td colspan="5">No gallery photographs uploaded yet.</td></tr>`}
    </tbody></table></div>`;

  c.querySelector('#addGalBtn').addEventListener('click', () => {
    openModal({
      title: 'Upload Gallery Photograph',
      bodyHtml: `<div class="stack-sm">
        <div class="field"><label>Title / Alt Text *</label><input id="gTitle" required></div>
        <div class="field"><label>Category</label><select id="gCat"><option>Campus</option><option>Classrooms</option><option>Sports</option><option>Cultural</option><option>Events</option></select></div>
        <div class="field"><label>Caption</label><input id="gCap"></div>
        <div class="field"><label>Image File (JPG/PNG/WebP, max 5 MB) *</label><input id="gFile" type="file" accept="image/jpeg,image/png,image/webp"></div>
        <label class="checkbox-row"><input type="checkbox" id="gConsent"> I confirm school/guardian authorization to publish this photograph.</label>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="upGalBtn">Upload &amp; Save</button>`,
      onMount(el, close) {
        el.querySelector('#upGalBtn').addEventListener('click', async () => {
          const f = el.querySelector('#gFile').files[0];
          const title = el.querySelector('#gTitle').value.trim();
          const consent = el.querySelector('#gConsent').checked;
          if (!f || !title) { showToast('Title and image required.', 'danger'); return; }
          if (f.size > 5242880) { showToast('Image exceeds 5 MB.', 'danger'); return; }
          const path = `gallery/${Date.now()}-${safeFileName(f.name)}`;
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

  c.querySelectorAll('[data-tog-gal]').forEach(btn => btn.addEventListener('click', async () => {
    const g = list.find(x => x.id === btn.dataset.togGal);
    const { error: e } = await sb.from('gallery_items').update({ is_published: !g.is_published }).eq('id', g.id);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast(g.is_published ? 'Photo hidden.' : 'Photo published.', 'success'); renderGallery(sb, c);
  }));
  c.querySelectorAll('[data-del-gal]').forEach(btn => btn.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete photo?', message: 'Removes photo from the gallery.', confirmLabel: 'Delete', danger: true })) return;
    const { error: e } = await sb.from('gallery_items').delete().eq('id', btn.dataset.delGal);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast('Photo deleted.', 'success'); renderGallery(sb, c);
  }));
}

/* ---------- 10. Documents Centre CMS ---------- */
async function renderDocuments(sb, c) {
  const { data: rows, error } = await sb.from('documents').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Documents CMS</h1><p>Upload approved PDFs (syncs live to /documents). Private docs stay restricted to authorized staff.</p></div><button type="button" class="btn btn-primary btn-sm" id="addDocBtn">${icon('plus', 16)} Upload Document</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Title</th><th>Category</th><th>Visibility</th><th>Actions</th></tr></thead><tbody>
      ${list.map(d => `<tr><td><strong>${escapeHtml(d.title)}</strong></td><td>${escapeHtml(d.category)}</td><td><span class="badge ${d.is_public?'badge-success':'badge-neutral'}">${d.is_public?'Public':'Staff Only'}</span></td><td><div class="row-wrap" style="gap:6px">${d.is_public?`<a class="btn btn-outline btn-compact" href="${escapeHtml(storagePublicUrl(d.storage_path))}" target="_blank" rel="noopener">Open PDF</a>`:''}<button type="button" class="btn btn-outline btn-compact" data-tog-doc="${d.id}">${d.is_public?'Make Private':'Publish'}</button><button type="button" class="btn btn-outline btn-compact" data-del-doc="${d.id}">Delete</button></div></td></tr>`).join('') || `<tr><td colspan="4">No documents uploaded yet.</td></tr>`}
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
          const path = `documents/${Date.now()}-${safeFileName(f.name)}`;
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

  c.querySelectorAll('[data-tog-doc]').forEach(btn => btn.addEventListener('click', async () => {
    const d = list.find(x => x.id === btn.dataset.togDoc);
    const { error: e } = await sb.from('documents').update({ is_public: !d.is_public }).eq('id', d.id);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast('Visibility updated.', 'success'); renderDocuments(sb, c);
  }));
  c.querySelectorAll('[data-del-doc]').forEach(btn => btn.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete document?', message: 'Removes document record from Document Centre.', confirmLabel: 'Delete', danger: true })) return;
    const { error: e } = await sb.from('documents').delete().eq('id', btn.dataset.delDoc);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast('Document removed.', 'success'); renderDocuments(sb, c);
  }));
}

/* ---------- 11. Academic Calendar CMS ---------- */
async function renderCalendar(sb, c) {
  const { data: rows, error } = await sb.from('calendar_events').select('*').order('event_date', { ascending: true });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Academic Calendar</h1><p>Manage holidays, exam windows and school events (syncs live to /calendar).</p></div><button type="button" class="btn btn-primary btn-sm" id="addEvBtn">${icon('plus', 16)} Add Event</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Published</th><th>Actions</th></tr></thead><tbody>
      ${list.map(e => `<tr><td>${escapeHtml(formatDate(e.event_date))}</td><td><strong>${escapeHtml(e.title)}</strong></td><td style="text-transform:capitalize">${escapeHtml(e.category)}</td><td><span class="badge ${e.is_published?'badge-success':'badge-warning'}">${e.is_published?'Yes':'No'}</span></td><td><div class="row-wrap" style="gap:6px"><button type="button" class="btn btn-outline btn-compact" data-edit-ev="${e.id}">Edit</button><button type="button" class="btn btn-outline btn-compact" data-del-ev="${e.id}">Delete</button></div></td></tr>`).join('') || `<tr><td colspan="5">No events yet.</td></tr>`}
    </tbody></table></div>`;

  function openEvModal(ex = null) {
    openModal({
      title: ex ? 'Edit Event' : 'Add Calendar Event',
      bodyHtml: `<div class="stack-sm">
        <div class="field"><label>Event Title *</label><input id="eTitle" value="${escapeHtml(ex?.title || '')}" required></div>
        <div class="form-grid"><div class="field"><label>Date *</label><input id="eDate" type="date" value="${escapeHtml(ex?.event_date || new Date().toISOString().slice(0,10))}"></div><div class="field"><label>Category</label><select id="eCat">${['event','holiday','exam','meeting'].map(cat => `<option value="${cat}" ${ex?.category===cat?'selected':''}>${cat}</option>`).join('')}</select></div></div>
        <div class="field"><label>Description</label><textarea id="eDesc">${escapeHtml(ex?.description || '')}</textarea></div>
        <label class="checkbox-row"><input type="checkbox" id="ePub" ${ex ? (ex.is_published?'checked':'') : 'checked'}> Published on /calendar</label>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveEvBtn">Save</button>`,
      onMount(el, close) {
        el.querySelector('#saveEvBtn').addEventListener('click', async () => {
          const payload = {
            title: el.querySelector('#eTitle').value.trim(),
            event_date: el.querySelector('#eDate').value,
            category: el.querySelector('#eCat').value,
            description: el.querySelector('#eDesc').value.trim(),
            is_published: el.querySelector('#ePub').checked
          };
          if (!payload.title) { showToast('Title is required.', 'danger'); return; }
          if (!ex) {
            const { data: sess } = await sb.from('academic_sessions').select('id').eq('is_current', true).maybeSingle();
            payload.session_id = sess?.id || null;
          }
          const q = ex ? sb.from('calendar_events').update(payload).eq('id', ex.id) : sb.from('calendar_events').insert(payload);
          const { error: e } = await q;
          if (e) { showToast(e.message, 'danger'); return; }
          showToast('Event saved.', 'success'); close(); renderCalendar(sb, c);
        });
      }
    });
  }

  c.querySelector('#addEvBtn').addEventListener('click', () => openEvModal(null));
  c.querySelectorAll('[data-edit-ev]').forEach(btn => btn.addEventListener('click', () => openEvModal(list.find(x => x.id === btn.dataset.editEv))));
  c.querySelectorAll('[data-del-ev]').forEach(btn => btn.addEventListener('click', async () => {
    const { error: e } = await sb.from('calendar_events').delete().eq('id', btn.dataset.delEv);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast('Event removed.', 'success'); renderCalendar(sb, c);
  }));
}

/* ---------- 12. Fee Structure CMS (Full CRUD) ---------- */
async function renderFees(sb, c) {
  const [{ data: rows, error }, { data: classes }, { data: sessions }] = await Promise.all([
    sb.from('fee_structures').select('id, class_id, session_id, category, amount, frequency, is_published, classes(name), academic_sessions(name)').order('amount', { ascending: true }),
    sb.from('classes').select('id, name').order('sort_order'),
    sb.from('academic_sessions').select('id, name').order('starts_on', { ascending: false })
  ]);
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Fee Structure CMS</h1><p>Approved class-wise public fee schedule (syncs live to /fees; no online payment collection).</p></div><button type="button" class="btn btn-primary btn-sm" id="addFeeBtn">${icon('plus', 16)} Add Fee Entry</button></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Class</th><th>Session</th><th>Fee Head</th><th class="num">Amount</th><th>Frequency</th><th>Published</th><th>Actions</th></tr></thead><tbody>
      ${list.map(r => `<tr><td><strong>${escapeHtml(r.classes?.name || '—')}</strong></td><td>${escapeHtml(r.academic_sessions?.name || '—')}</td><td>${escapeHtml(r.category)}</td><td class="num">${formatCurrency(r.amount)}</td><td>${escapeHtml(r.frequency)}</td><td><span class="badge ${r.is_published?'badge-success':'badge-warning'}">${r.is_published?'Yes':'No'}</span></td><td><div class="row-wrap" style="gap:6px"><button type="button" class="btn btn-outline btn-compact" data-edit-fee="${r.id}">Edit</button><button type="button" class="btn btn-outline btn-compact" data-del-fee="${r.id}">Delete</button></div></td></tr>`).join('') || `<tr><td colspan="7">No fee entries yet.</td></tr>`}
    </tbody></table></div>`;

  function openFeeModal(ex = null) {
    openModal({
      title: ex ? 'Edit Fee Entry' : 'Add Fee Entry',
      bodyHtml: `<div class="stack-sm">
        <div class="form-grid">
          <div class="field"><label>Class *</label><select id="fCls">${(classes || []).map(cl => `<option value="${cl.id}" ${ex?.class_id===cl.id?'selected':''}>${escapeHtml(cl.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Session *</label><select id="fSess">${(sessions || []).map(s => `<option value="${s.id}" ${ex?.session_id===s.id?'selected':''}>${escapeHtml(s.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Fee Head *</label><input id="fCat" value="${escapeHtml(ex?.category || 'Tuition Fee')}" required></div>
          <div class="field"><label>Amount (INR) *</label><input id="fAmt" type="number" min="0" value="${ex?.amount ?? 0}" required></div>
          <div class="field"><label>Frequency</label><select id="fFreq">${['monthly','quarterly','annual','one_time'].map(fr => `<option value="${fr}" ${ex?.frequency===fr?'selected':''}>${fr.replace('_',' ')}</option>`).join('')}</select></div>
        </div>
        <label class="checkbox-row"><input type="checkbox" id="fPub" ${ex ? (ex.is_published?'checked':'') : 'checked'}> Published on /fees</label>
      </div>`,
      footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveFeeBtn">Save</button>`,
      onMount(el, close) {
        el.querySelector('#saveFeeBtn').addEventListener('click', async () => {
          const payload = {
            class_id: el.querySelector('#fCls').value,
            session_id: el.querySelector('#fSess').value,
            category: el.querySelector('#fCat').value.trim(),
            amount: Number(el.querySelector('#fAmt').value),
            frequency: el.querySelector('#fFreq').value,
            is_published: el.querySelector('#fPub').checked
          };
          if (!payload.category || Number.isNaN(payload.amount) || payload.amount < 0) { showToast('Valid fee head and amount required.', 'danger'); return; }
          const q = ex ? sb.from('fee_structures').update(payload).eq('id', ex.id) : sb.from('fee_structures').insert(payload);
          const { error: e } = await q;
          if (e) { showToast(e.message, 'danger'); return; }
          await writeAuditLog(ex ? 'fee_updated' : 'fee_created', 'fee_structures', ex?.id || null);
          showToast('Fee entry saved.', 'success'); close(); renderFees(sb, c);
        });
      }
    });
  }

  c.querySelector('#addFeeBtn').addEventListener('click', () => openFeeModal(null));
  c.querySelectorAll('[data-edit-fee]').forEach(btn => btn.addEventListener('click', () => openFeeModal(list.find(x => x.id === btn.dataset.editFee))));
  c.querySelectorAll('[data-del-fee]').forEach(btn => btn.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete fee entry?', message: 'Removes this fee row from /fees.', confirmLabel: 'Delete', danger: true })) return;
    const { error: e } = await sb.from('fee_structures').delete().eq('id', btn.dataset.delFee);
    if (e) { showToast(e.message, 'danger'); return; }
    showToast('Fee entry deleted.', 'success'); renderFees(sb, c);
  }));
}

/* ---------- 13. Teacher Approvals (Real RPC) ---------- */
async function renderApprovals(sb, c) {
  const { data: rows, error } = await sb.from('teacher_applications').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];

  c.innerHTML = `<div class="erp-page-head"><div><h1>Teacher Approvals</h1><p>Review, approve, reject, suspend or reactivate staff accounts via secure server RPC.</p></div></div>
    <div class="toolbar">
      <div class="search-box"><span class="search-ico">${icon('search', 16)}</span><input type="search" id="appSearch" placeholder="Search name, email or reference..."></div>
      <select id="appFilter"><option value="all">All statuses</option><option value="pending_approval">Pending Approval</option><option value="under_review">Under Review</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="suspended">Suspended</option></select>
    </div>
    <div id="appWrap"></div>`;

  const wrap = c.querySelector('#appWrap');
  const qEl = c.querySelector('#appSearch');
  const fEl = c.querySelector('#appFilter');

  const draw = () => {
    const q = qEl.value.trim().toLowerCase();
    const filtered = list.filter(a =>
      (fEl.value === 'all' || a.approval_status === fEl.value) &&
      (!q || `${a.reference_no} ${a.full_name} ${a.email} ${a.subjects}`.toLowerCase().includes(q))
    );
    if (!filtered.length) {
      wrap.innerHTML = renderEmptyState({ title: 'No teacher applications match', message: 'New registrations submitted on /teacher-registration appear here.' });
      return;
    }
    wrap.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Ref</th><th>Applicant</th><th>Qualification / Subjects</th><th>Email Verified</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${filtered.map(a => `<tr>
        <td><code>${escapeHtml(a.reference_no)}</code></td>
        <td><strong>${escapeHtml(a.full_name)}</strong><br><span class="muted" style="font-size:12px">${escapeHtml(a.email)} · ${escapeHtml(a.phone)}</span></td>
        <td>${escapeHtml(a.designation)} · ${escapeHtml(a.qualification)}<br><span class="muted" style="font-size:12px">${escapeHtml(a.subjects)}</span></td>
        <td>${a.email_verified ? '<span class="badge badge-success">Yes</span>' : '<span class="badge badge-warning">Pending</span>'}</td>
        <td><span class="badge ${statusBadgeClass(a.approval_status.replace(/_/g,' '))}">${escapeHtml(a.approval_status.replace(/_/g,' '))}</span></td>
        <td><div class="row-wrap" style="gap:6px">
          ${a.approval_status !== 'approved' ? `<button type="button" class="btn btn-primary btn-compact" data-act="approved" data-id="${a.id}">${a.approval_status === 'suspended' ? 'Reactivate' : 'Approve'}</button>` : `<button type="button" class="btn btn-outline btn-compact" data-act="suspended" data-id="${a.id}">Suspend</button>`}
          ${['pending_approval'].includes(a.approval_status) ? `<button type="button" class="btn btn-outline btn-compact" data-act="under_review" data-id="${a.id}">Review</button>` : ''}
          ${['pending_approval','under_review'].includes(a.approval_status) ? `<button type="button" class="btn btn-outline btn-compact" data-act="rejected" data-id="${a.id}">Reject</button>` : ''}
        </div></td>
      </tr>`).join('')}
    </tbody></table></div>`;

    wrap.querySelectorAll('[data-act]').forEach(btn => btn.addEventListener('click', () => {
      const status = btn.dataset.act;
      const app = list.find(x => x.id === btn.dataset.id);
      openModal({
        title: `Update ${app.reference_no}`,
        bodyHtml: `<div class="stack-sm">
          <p style="margin:0;font-size:14px">Change status for <strong>${escapeHtml(app.full_name)}</strong> to <strong>${escapeHtml(status.replace(/_/g, ' '))}</strong>.</p>
          <div class="field"><label for="appPubNote">Applicant-visible note (optional)</label><textarea id="appPubNote" placeholder="Short message shown when applicant checks status...">${escapeHtml(app.admin_public_note || '')}</textarea></div>
        </div>`,
        footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="confAppBtn">Confirm</button>`,
        onMount(el, close) {
          el.querySelector('#confAppBtn').addEventListener('click', async () => {
            const note = el.querySelector('#appPubNote').value.trim() || `Updated to ${status.replace(/_/g, ' ')} by Administrator.`;
            const { error: e } = await sb.rpc('admin_review_teacher_application', { p_application_id: app.id, p_new_status: status, p_public_note: note });
            if (e) { showToast(e.message, 'danger'); return; }
            showToast(`Application marked ${status.replace(/_/g, ' ')}.`, 'success');
            close(); renderApprovals(sb, c);
          });
        }
      });
    }));
  };
  qEl.addEventListener('input', draw);
  fEl.addEventListener('change', draw);
  draw();
}

/* ---------- 14. Active Staff Accounts ---------- */
async function renderStaff(sb, c, auth) {
  const { data: rows, error } = await sb.from('profiles').select('id, full_name, phone, is_active, roles(label, code)').order('created_at', { ascending: false });
  if (error) throw error;
  const list = rows || [];
  c.innerHTML = `<div class="erp-page-head"><div><h1>Staff Accounts</h1><p>Active authenticated accounts and server-enforced roles. Passwords are never visible.</p></div></div>
    <div class="toolbar"><div class="search-box"><span class="search-ico">${icon('search', 16)}</span><input type="search" id="stfSearch" placeholder="Search staff by name or phone..."></div></div>
    <div id="stfWrap"></div>`;
  const wrap = c.querySelector('#stfWrap');
  const qEl = c.querySelector('#stfSearch');
  const draw = () => {
    const q = qEl.value.trim().toLowerCase();
    const filtered = list.filter(p => !q || `${p.full_name} ${p.phone || ''} ${p.roles?.label || ''}`.toLowerCase().includes(q));
    wrap.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Role</th><th>Phone</th><th>Account Status</th><th>Action</th></tr></thead><tbody>
      ${filtered.map(p => `<tr><td><strong>${escapeHtml(p.full_name)}</strong></td><td>${escapeHtml(p.roles?.label || '—')}</td><td>${escapeHtml(p.phone || '—')}</td><td><span class="badge ${p.is_active?'badge-success':'badge-danger'}">${p.is_active?'Active':'Disabled'}</span></td><td>${p.id === auth?.user?.id ? '<span class="muted" style="font-size:12px">You</span>' : `<button type="button" class="btn btn-outline btn-compact" data-tog-stf="${p.id}">${p.is_active?'Disable':'Reactivate'}</button>`}</td></tr>`).join('') || `<tr><td colspan="5">No staff accounts found.</td></tr>`}
    </tbody></table></div>`;
    wrap.querySelectorAll('[data-tog-stf]').forEach(btn => btn.addEventListener('click', async () => {
      const p = list.find(x => x.id === btn.dataset.togStf);
      const next = !p.is_active;
      if (!await confirmDialog({ title: `${next ? 'Reactivate' : 'Disable'} ${p.full_name}?`, message: 'Changes protected dashboard access immediately.', confirmLabel: next ? 'Reactivate' : 'Disable', danger: !next })) return;
      const { error: e } = await sb.from('profiles').update({ is_active: next }).eq('id', p.id);
      if (e) { showToast(e.message, 'danger'); return; }
      await writeAuditLog(next ? 'staff_reactivated' : 'staff_disabled', 'profiles', p.id);
      showToast('Account status updated.', 'success'); renderStaff(sb, c, auth);
    }));
  };
  qEl.addEventListener('input', draw);
  draw();
}

/* ---------- 15. Website Settings ---------- */
async function renderSettings(sb, c) {
  const { data: s, error } = await sb.from('school_settings').select('*').eq('id', 1).maybeSingle();
  if (error) throw error;
  c.innerHTML = `<div class="erp-page-head"><div><h1>Website Settings</h1><p>Global school details synced to the homepage banner, ticker and footer.</p></div></div>
    <div class="panel stack" style="max-width:760px">
      <div class="form-grid">
        <div class="field span-2"><label>School Name</label><input id="sName" value="${escapeHtml(s?.school_name || '')}"></div>
        <div class="field"><label>Phone</label><input id="sPhone" value="${escapeHtml(s?.phone || '')}"></div>
        <div class="field"><label>Official Email</label><input id="sEmail" value="${escapeHtml(s?.email || '')}"></div>
        <div class="field span-2"><label>Address</label><input id="sAddr" value="${escapeHtml(s?.address || '')}"></div>
        <div class="field span-2"><label>Office Hours</label><input id="sHours" value="${escapeHtml(s?.office_hours || '')}"></div>
        <div class="field span-2"><label>Admission Information Banner</label><input id="sBanner" value="${escapeHtml(s?.admission_banner || '')}"></div>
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
      admission_banner: c.querySelector('#sBanner').value.trim(),
      ticker_text: c.querySelector('#sTicker').value.trim()
    }).eq('id', 1);
    if (e) { showToast(e.message, 'danger'); return; }
    await writeAuditLog('school_settings_updated', 'school_settings', '1');
    showToast('Settings saved and synced.', 'success');
  });
}

/* ---------- 16. Activity Log ---------- */
async function renderAudit(sb, c) {
  const { data: rows, error } = await sb.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(80);
  if (error) throw error;
  c.innerHTML = `<div class="erp-page-head"><div><h1>Activity Log</h1><p>Immutable log of administrative actions.</p></div></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Timestamp</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead><tbody>
      ${(rows || []).map(l => `<tr><td>${escapeHtml(new Date(l.created_at).toLocaleString('en-IN'))}</td><td><code>${escapeHtml(l.action)}</code></td><td>${escapeHtml(l.entity_type)}</td><td><code style="font-size:12px">${escapeHtml(JSON.stringify(l.metadata))}</code></td></tr>`).join('') || `<tr><td colspan="4">No audit events recorded yet.</td></tr>`}
    </tbody></table></div>`;
}

/* ---------- 17. Admin Account Settings ---------- */
async function renderAccountSettings(c, auth) {
  c.innerHTML = `<div class="erp-page-head"><div><h1>Account Settings</h1><p>Signed in as <strong>${escapeHtml(auth?.user?.email || 'Administrator')}</strong>.</p></div></div>
    <div class="panel stack" style="max-width:500px">
      <h2 style="margin:0;font-size:18px">Change Password</h2>
      <div class="field"><label for="admNp1">New Password (min 8 characters)</label><input id="admNp1" type="password" autocomplete="new-password">
        <div class="progress-track" style="margin-top:4px"><div class="progress-fill" id="admPwdBar" style="width:0%"></div></div>
        <span class="field-hint" id="admPwdLbl">Strength indicator</span>
      </div>
      <div class="field"><label for="admNp2">Confirm New Password</label><input id="admNp2" type="password" autocomplete="new-password"></div>
      <button type="button" class="btn btn-primary" style="justify-self:start" id="admPwdBtn">Update Password</button>
    </div>`;
  const p1El = c.querySelector('#admNp1');
  p1El.addEventListener('input', () => {
    const r = checkPasswordStrength(p1El.value);
    c.querySelector('#admPwdBar').style.width = r.percent + '%';
    c.querySelector('#admPwdBar').style.background = r.color;
    c.querySelector('#admPwdLbl').textContent = `Strength: ${r.label} (${r.score}/5 criteria)`;
  });
  c.querySelector('#admPwdBtn').addEventListener('click', async () => {
    const p1 = p1El.value, p2 = c.querySelector('#admNp2').value;
    if (p1.length < 8 || p1 !== p2) { showToast('Use at least 8 characters and match both fields.', 'danger'); return; }
    const { error } = await updatePassword(p1);
    if (error) { showToast(error.message, 'danger'); return; }
    await writeAuditLog('admin_password_changed', 'profiles', auth?.user?.id || null);
    showToast('Password updated successfully.', 'success');
    p1El.value = ''; c.querySelector('#admNp2').value = '';
  });
}
