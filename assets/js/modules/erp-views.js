/* ==========================================================================
   CBS Inter College — Reusable ERP Module Views (Modules 24–29)
   All data rendered here is EXPLICITLY FICTIONAL STAGE A SAMPLE DATA.
   ========================================================================== */

import {
  SAMPLE_CLASSES,
  SAMPLE_SECTIONS,
  SAMPLE_STUDENTS,
  SAMPLE_TEACHERS,
  SAMPLE_TIMETABLE,
  SAMPLE_HOMEWORK,
  SAMPLE_EXAMS,
  SAMPLE_MARKS,
  SAMPLE_FEE_LEDGER,
  SAMPLE_COMPLAINTS,
  SAMPLE_ADMISSIONS,
  SAMPLE_NOTICES,
  SAMPLE_DOCUMENTS
} from '../data/mock-data.js';
import {
  renderBarChart,
  renderDonutChart,
  statusBadgeClass,
  showToast,
  openModal,
  confirmDialog,
  exportCsv
} from '../components/ui.js';
import { escapeHtml, formatDate } from '../utils/validate.js';

/* ---------- Module 24: Digital Attendance Management ---------- */
export function renderAttendanceView(container, { readOnly = false } = {}) {
  const states = Object.fromEntries(SAMPLE_STUDENTS.map(s => [s.id, s.attendancePct >= 85 ? 'Present' : s.attendancePct >= 80 ? 'Leave' : 'Absent']));

  function draw() {
    const presentCount = Object.values(states).filter(v => v === 'Present').length;
    const absentCount = Object.values(states).filter(v => v === 'Absent').length;
    const leaveCount = Object.values(states).filter(v => v === 'Leave').length;

    container.innerHTML = `
      <div class="erp-page-head">
        <div>
          <h1>Digital Attendance Management</h1>
          <p>Module 24 · Daily register, draft saving, CSV export &amp; attendance analytics (Sample Data)</p>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn btn-outline btn-sm" id="attExportBtn">Export CSV</button>
          ${readOnly ? '' : `<button type="button" class="btn btn-primary btn-sm" id="attSaveBtn">Save Draft (Simulated)</button>`}
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-top"><span>Present Today</span><span class="kpi-ico">✓</span></div><div class="kpi-val">${presentCount}</div><div class="kpi-sub">Sample roster</div></div>
        <div class="kpi-card"><div class="kpi-top"><span>Absent</span><span class="kpi-ico">✕</span></div><div class="kpi-val">${absentCount}</div><div class="kpi-sub">Follow-up preview</div></div>
        <div class="kpi-card"><div class="kpi-top"><span>On Leave</span><span class="kpi-ico">◷</span></div><div class="kpi-val">${leaveCount}</div><div class="kpi-sub">Approved slot</div></div>
        <div class="kpi-card"><div class="kpi-top"><span>Attendance Rate</span><span class="kpi-ico">%</span></div><div class="kpi-val">${Math.round((presentCount / SAMPLE_STUDENTS.length) * 100)}%</div><div class="kpi-sub">Current register</div></div>
      </div>

      <div class="grid-2">
        <div class="panel">
          <div class="panel-head"><h2>Daily Register Filters</h2></div>
          <div class="toolbar" style="margin-bottom:0">
            <select id="attClass" aria-label="Select class">${SAMPLE_CLASSES.map(c => `<option ${c === 'Class 10' ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}</select>
            <select id="attSec" aria-label="Select section">${SAMPLE_SECTIONS.map(s => `<option>Section ${escapeHtml(s)}</option>`).join('')}</select>
            <input type="date" value="2026-12-28" aria-label="Attendance date" style="min-height:44px;padding:8px 12px;border:1px solid var(--cbs-line-strong);border-radius:var(--radius-sm);background:#fff">
          </div>
        </div>
        <div class="panel">
          <div class="panel-head"><h2>Monthly Trend (Sample %)</h2></div>
          <div class="chart-box">${renderBarChart({
            ariaLabel: 'Monthly sample attendance percentage chart',
            unit: '%',
            data: [
              { label: 'Jul', value: 88 }, { label: 'Aug', value: 91 },
              { label: 'Sep', value: 89 }, { label: 'Oct', value: 93, highlight: true },
              { label: 'Nov', value: 90 }, { label: 'Dec', value: 92 }
            ]
          })}</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Student Roster (Fictional Sample)</h2></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Roll</th><th>Student Name</th><th>Class</th><th>Monthly %</th><th>Status</th></tr></thead>
            <tbody>
              ${SAMPLE_STUDENTS.map(s => {
                const st = states[s.id];
                return `<tr>
                  <td>${s.roll}</td>
                  <td><strong>${escapeHtml(s.name)}</strong></td>
                  <td>${escapeHtml(s.class)}-${escapeHtml(s.section)}</td>
                  <td>${s.attendancePct}%</td>
                  <td>${readOnly
                    ? `<span class="badge ${statusBadgeClass(st)}">${st}</span>`
                    : `<div class="att-toggle" role="group" aria-label="Attendance for ${escapeHtml(s.name)}">
                        <button type="button" data-sid="${s.id}" data-val="Present" class="${st === 'Present' ? 'is-present' : ''}">P</button>
                        <button type="button" data-sid="${s.id}" data-val="Absent" class="${st === 'Absent' ? 'is-absent' : ''}">A</button>
                        <button type="button" data-sid="${s.id}" data-val="Leave" class="${st === 'Leave' ? 'is-leave' : ''}">L</button>
                      </div>`}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-sid]').forEach(btn => {
      btn.addEventListener('click', () => {
        states[btn.dataset.sid] = btn.dataset.val;
        draw();
      });
    });
    container.querySelector('#attSaveBtn')?.addEventListener('click', () => showToast('Attendance draft saved in memory only (Stage A simulation).', 'success'));
    container.querySelector('#attExportBtn')?.addEventListener('click', () => {
      exportCsv('cbs-sample-attendance.csv', ['Roll', 'Student', 'Class', 'Status'], SAMPLE_STUDENTS.map(s => [s.roll, s.name, `${s.class}-${s.section}`, states[s.id]]));
      showToast('Exported fictional sample attendance CSV.', 'info');
    });
  }
  draw();
}

/* ---------- Module 25: Homework and Assignments ---------- */
export function renderHomeworkView(container, { canCreate = true, studentMode = false } = {}) {
  const items = structuredClone(SAMPLE_HOMEWORK);
  function draw() {
    container.innerHTML = `
      <div class="erp-page-head">
        <div>
          <h1>Homework &amp; Assignments</h1>
          <p>Module 25 · Assignment lists, due dates, attachments, submission status &amp; feedback (Sample Data)</p>
        </div>
        ${canCreate ? `<button type="button" class="btn btn-primary btn-sm" id="newHwBtn">+ Create Assignment</button>` : ''}
      </div>

      <div class="grid-3">
        ${items.map(hw => `
          <article class="panel stack-sm">
            <div class="row-between">
              <span class="badge badge-green badge-plain">${escapeHtml(hw.subject)}</span>
              <span class="badge ${statusBadgeClass(studentMode ? hw.studentStatus : hw.status)}">${escapeHtml(studentMode ? hw.studentStatus : hw.status)}</span>
            </div>
            <h2 style="margin:4px 0 0;font-size:17px">${escapeHtml(hw.title)}</h2>
            <p class="muted" style="margin:0;font-size:13px">${escapeHtml(hw.class)} · Due ${escapeHtml(formatDate(hw.dueDate))}</p>
            ${studentMode
              ? `<button type="button" class="btn ${hw.studentStatus === 'Submitted' ? 'btn-outline' : 'btn-primary'} btn-sm" data-submit-hw="${hw.id}">${hw.studentStatus === 'Submitted' ? 'View Feedback (Demo)' : 'Submit Preview'}</button>`
              : `<div class="progress-track"><div class="progress-fill" style="width:${Math.round((hw.submitted / hw.total) * 100)}%"></div></div>
                 <span class="muted" style="font-size:12px">${hw.submitted} / ${hw.total} sample submissions received</span>`}
          </article>
        `).join('')}
      </div>
    `;

    container.querySelector('#newHwBtn')?.addEventListener('click', () => {
      openModal({
        title: 'Create Assignment (Preview)',
        bodyHtml: `
          <form id="hwCreateForm" class="stack-sm">
            <div class="field"><label for="hwTitle">Title</label><input id="hwTitle" required placeholder="e.g. Chapter 5 Practice Sheet"></div>
            <div class="form-grid">
              <div class="field"><label for="hwClass">Class</label><select id="hwClass"><option>Class 10-A</option><option>Class 11 (Science)</option><option>Class 12 (Arts)</option></select></div>
              <div class="field"><label for="hwSubj">Subject</label><select id="hwSubj"><option>Mathematics</option><option>Science</option><option>English</option><option>Hindi</option></select></div>
            </div>
            <div class="field"><label for="hwDue">Due Date</label><input id="hwDue" type="date" value="2027-01-05" required></div>
            <div class="field"><label for="hwFile">Attachment (UI only)</label><input id="hwFile" type="file" accept=".pdf,.jpg,.png"></div>
          </form>
        `,
        footerHtml: `<button type="button" class="btn btn-outline" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="saveHwBtn">Save Assignment (Simulated)</button>`,
        onMount(el, close) {
          el.querySelector('#saveHwBtn').addEventListener('click', () => {
            const t = el.querySelector('#hwTitle').value.trim();
            if (!t) { showToast('Please enter an assignment title.', 'danger'); return; }
            items.unshift({ id: 'HW-' + Date.now(), title: t + ' [Sample]', class: el.querySelector('#hwClass').value, subject: el.querySelector('#hwSubj').value, dueDate: el.querySelector('#hwDue').value, teacher: 'Current Role', submitted: 0, total: 32, status: 'Active', studentStatus: 'Pending' });
            close();
            draw();
            showToast('Assignment added to local preview session.', 'success');
          });
        }
      });
    });

    container.querySelectorAll('[data-submit-hw]').forEach(btn => {
      btn.addEventListener('click', () => {
        const hw = items.find(x => x.id === btn.dataset.submitHw);
        if (!hw) return;
        if (hw.studentStatus === 'Submitted') {
          openModal({ title: 'Teacher Feedback (Sample)', bodyHtml: `<p style="margin:0"><strong>${escapeHtml(hw.title)}</strong></p><p class="muted">Sample remark: Neat work, review Q4 sign convention.</p>`, footerHtml: `<button type="button" class="btn btn-primary" data-modal-close>Close</button>` });
        } else {
          hw.studentStatus = 'Submitted';
          draw();
          showToast('Submission simulated in Stage A preview.', 'success');
        }
      });
    });
  }
  draw();
}

/* ---------- Module 26: Timetable Management ---------- */
export function renderTimetableView(container, { editable = false } = {}) {
  const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  container.innerHTML = `
    <div class="erp-page-head">
      <div>
        <h1>Timetable Management</h1>
        <p>Module 26 · Weekly class-wise schedule, break indicators &amp; conflict preview (Sample Data)</p>
      </div>
      <div class="row-wrap">
        <select aria-label="Select timetable class" style="min-height:44px;padding:8px 12px;border:1px solid var(--cbs-line-strong);border-radius:var(--radius-sm);background:#fff">
          <option>Class 10 – Section A</option>
          <option>Class 11 – Science</option>
          <option>Class 12 – Arts</option>
        </select>
        ${editable ? `<button type="button" class="btn btn-primary btn-sm" id="ttConflictBtn">Check Conflicts (Demo)</button>` : ''}
      </div>
    </div>

    <div class="panel">
      <div class="table-wrap">
        <table class="tt-grid">
          <thead><tr><th>Time</th>${dayNames.map(d => `<th>${d}</th>`).join('')}</tr></thead>
          <tbody>
            ${SAMPLE_TIMETABLE.map(row => row.isBreak
              ? `<tr class="tt-break"><td colspan="7">${escapeHtml(row.label)}</td></tr>`
              : `<tr><th style="background:var(--cbs-cream);color:var(--cbs-ink)">${escapeHtml(row.time)}</th>${days.map(d => `<td><div class="tt-slot"><strong>${escapeHtml(row[d][0])}</strong><span>${escapeHtml(row[d][1])}</span></div></td>`).join('')}</tr>`
            ).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  container.querySelector('#ttConflictBtn')?.addEventListener('click', () => showToast('0 scheduling conflicts detected in sample timetable.', 'success'));
}

/* ---------- Module 27: Examination and Results ---------- */
export function renderExamsView(container, { teacherMode = false, studentMode = false } = {}) {
  const totalObt = SAMPLE_MARKS.reduce((a, b) => a + b.obtained, 0);
  const totalMax = SAMPLE_MARKS.reduce((a, b) => a + b.max, 0);
  const pct = Math.round((totalObt / totalMax) * 100);

  container.innerHTML = `
    <div class="erp-page-head">
      <div>
        <h1>Examination &amp; Results</h1>
        <p>Module 27 · Schedule, grade preview &amp; report card layout. No fabricated results represent real students.</p>
      </div>
      ${teacherMode ? `<button type="button" class="btn btn-primary btn-sm" id="saveMarksBtn">Save Marks Draft (Simulated)</button>` : `<button type="button" class="btn btn-outline btn-sm" onclick="window.print()">Print Report Preview</button>`}
    </div>

    <div class="callout callout-preview"><strong>Important:</strong> All marks, percentages and grades shown below are 100% fictional placeholder figures created solely to demonstrate Stage A UI components.</div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-head"><h2>Examination Schedule (Sample)</h2></div>
        <div class="table-wrap">
          <table class="data-table" style="min-width:460px">
            <thead><tr><th>Exam</th><th>Class</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>
              ${SAMPLE_EXAMS.map(ex => `<tr><td><strong>${escapeHtml(ex.name)}</strong><br><span class="muted" style="font-size:12px">${escapeHtml(ex.subject)} · Max ${ex.maxMarks}</span></td><td>${escapeHtml(ex.class)}</td><td>${escapeHtml(formatDate(ex.date))}</td><td><span class="badge ${statusBadgeClass(ex.status)}">${escapeHtml(ex.status)}</span></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Subject Score Distribution (Sample)</h2></div>
        <div class="chart-box">${renderBarChart({
          ariaLabel: 'Sample subject score chart',
          data: SAMPLE_MARKS.map(m => ({ label: m.subject.slice(0, 6), value: m.obtained, highlight: m.obtained >= 85 }))
        })}</div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h2>${teacherMode ? 'Marks Entry Preview' : 'Report Card Preview (Fictional)'}</h2>
        <span class="badge badge-gold badge-plain">Sample Total: ${totalObt}/${totalMax} (${pct}%)</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Subject</th><th>Max Marks</th><th>Marks Obtained</th><th>Grade (Demo)</th></tr></thead>
          <tbody>
            ${SAMPLE_MARKS.map(m => `<tr>
              <td><strong>${escapeHtml(m.subject)}</strong></td>
              <td>${m.max}</td>
              <td>${teacherMode
                ? `<input type="number" min="0" max="${m.max}" value="${m.obtained}" aria-label="Marks for ${escapeHtml(m.subject)}" style="width:90px;min-height:40px;padding:6px 10px;border:1px solid var(--cbs-line-strong);border-radius:var(--radius-xs)">`
                : `${m.obtained}`}</td>
              <td><span class="badge badge-green badge-plain">${escapeHtml(m.grade)}</span></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  container.querySelector('#saveMarksBtn')?.addEventListener('click', () => showToast('Marks draft saved in Stage A preview only.', 'success'));
}

/* ---------- Module 28: Fee Management ---------- */
export function renderFeesView(container, { adminMode = false } = {}) {
  container.innerHTML = `
    <div class="erp-page-head">
      <div>
        <h1>Fee Management</h1>
        <p>Module 28 · Ledger, paid/pending/overdue statuses &amp; receipt preview. Real payments are NOT active in Stage A.</p>
      </div>
      ${adminMode ? `<button type="button" class="btn btn-outline btn-sm" id="feeCsvBtn">Export Ledger CSV</button>` : ''}
    </div>

    <div class="callout callout-preview"><strong>No Real Payments or Receipts:</strong> Official CBS fee amounts await school supply. This module never processes payments or issues authentic payment receipts.</div>

    <div class="panel">
      <div class="panel-head"><h2>Student Fee Ledger (Sample Preview)</h2></div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Student</th><th>Class</th><th>Fee Head</th><th>Amount</th><th>Due Date</th><th>Status</th><th>Receipt</th></tr></thead>
          <tbody>
            ${SAMPLE_FEE_LEDGER.map(f => `<tr>
              <td><strong>${escapeHtml(f.student)}</strong></td>
              <td>${escapeHtml(f.class)}</td>
              <td>${escapeHtml(f.head)}</td>
              <td>${escapeHtml(f.displayAmount)}</td>
              <td>${escapeHtml(formatDate(f.dueDate))}</td>
              <td><span class="badge ${statusBadgeClass(f.status)}">${escapeHtml(f.status)}</span></td>
              <td>${f.status === 'Paid' ? `<button type="button" class="btn btn-outline btn-compact" data-rcp="${escapeHtml(f.receipt)}">Preview</button>` : '—'}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  container.querySelector('#feeCsvBtn')?.addEventListener('click', () => {
    exportCsv('cbs-sample-fee-ledger.csv', ['Student', 'Class', 'Head', 'Status'], SAMPLE_FEE_LEDGER.map(f => [f.student, f.class, f.head, f.status]));
    showToast('Exported sample fee ledger CSV.', 'info');
  });
  container.querySelectorAll('[data-rcp]').forEach(b => b.addEventListener('click', () => {
    openModal({
      title: 'Receipt Preview (NOT Official)',
      bodyHtml: `<div class="callout callout-preview" style="margin-bottom:12px"><strong>Watermark:</strong> Demonstration UI layout only — NOT a valid financial receipt.</div><p style="margin:0">Reference: <code>${escapeHtml(b.dataset.rcp)}</code><br>Amount: Pending school configuration.</p>`,
      footerHtml: `<button type="button" class="btn btn-primary" data-modal-close>Close</button>`
    });
  }));
}

/* ---------- Module 29: Complaint Tracking ---------- */
export function renderComplaintsView(container, { adminMode = false } = {}) {
  const list = structuredClone(SAMPLE_COMPLAINTS);
  function draw() {
    container.innerHTML = `
      <div class="erp-page-head">
        <div>
          <h1>Complaint Tracking</h1>
          <p>Module 29 · Reference tracking, assignment, response workflow &amp; status timeline (Sample Data)</p>
        </div>
      </div>

      <div class="panel">
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Reference</th><th>Category</th><th>Submitted</th><th>Assigned To</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.map(c => `<tr>
                <td><code>${escapeHtml(c.ref)}</code></td>
                <td><strong>${escapeHtml(c.category)}</strong></td>
                <td>${escapeHtml(formatDate(c.date))}</td>
                <td>${escapeHtml(c.assignedTo)}</td>
                <td><span class="badge ${statusBadgeClass(c.status)}">${escapeHtml(c.status)}</span></td>
                <td><button type="button" class="btn btn-outline btn-compact" data-view-c="${escapeHtml(c.ref)}">Manage</button></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    container.querySelectorAll('[data-view-c]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = list.find(x => x.ref === btn.dataset.viewC);
        if (!c) return;
        openModal({
          title: `${c.ref} — ${c.category}`,
          bodyHtml: `
            <div class="stack-sm">
              <p style="margin:0">${escapeHtml(c.description)}</p>
              <div class="callout callout-info" style="font-size:13px"><strong>Public response:</strong> ${escapeHtml(c.response)}</div>
              ${adminMode ? `<div class="field"><label for="cStatusSel">Update Status (Simulated)</label><select id="cStatusSel"><option>Received</option><option>Under Review</option><option>Resolved</option><option>Closed</option></select></div><div class="field"><label for="cNote">Internal Note (Admin/Principal only in Stage B)</label><textarea id="cNote">${escapeHtml(c.internalNotes)}</textarea></div>` : ''}
              <div class="timeline" style="margin-top:8px">${c.timeline.map(t => `<div class="timeline-item"><strong>${escapeHtml(t.label)}</strong><time>${escapeHtml(formatDate(t.date))}</time><p>${escapeHtml(t.note)}</p></div>`).join('')}</div>
            </div>
          `,
          footerHtml: `${adminMode ? `<button type="button" class="btn btn-primary" id="saveCBtn">Update (Simulated)</button>` : ''}<button type="button" class="btn btn-outline" data-modal-close>Close</button>`,
          onMount(el, close) {
            const sel = el.querySelector('#cStatusSel');
            if (sel) sel.value = c.status;
            el.querySelector('#saveCBtn')?.addEventListener('click', () => {
              c.status = sel.value;
              c.internalNotes = el.querySelector('#cNote').value;
              c.timeline.push({ label: c.status, date: new Date().toISOString().slice(0, 10), note: 'Updated in Stage A UI preview.' });
              close();
              draw();
              showToast(`Status updated to ${c.status} (simulation only).`, 'success');
            });
          }
        });
      });
    });
  }
  draw();
}

export function renderSimpleTablePanel({ title, subtitle = '', columns, rows, actionLabel = '', onAction = null }) {
  return `
    <div class="erp-page-head">
      <div><h1>${escapeHtml(title)}</h1>${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''}</div>
      ${actionLabel ? `<button type="button" class="btn btn-primary btn-sm" id="panelTopAction">${escapeHtml(actionLabel)}</button>` : ''}
    </div>
    <div class="panel">
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr>${columns.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
          <tbody>${rows.map(r => `<tr>${r.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
    </div>
  `;
}

export { SAMPLE_STUDENTS, SAMPLE_TEACHERS, SAMPLE_ADMISSIONS, SAMPLE_NOTICES, SAMPLE_DOCUMENTS, renderDonutChart, renderBarChart, confirmDialog };
