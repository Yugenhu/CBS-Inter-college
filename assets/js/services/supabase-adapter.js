/* ==========================================================================
   CBS Inter College — Stage B Supabase Service Adapter
   Drop-in replacement for mock-adapter.js implementing SERVICE_CONTRACTS.
   Enforces server-side Auth + PostgreSQL RLS + Edge Functions.
   ========================================================================== */

import { SUPABASE_CONFIG } from '../config/supabase-config.js';

let clientPromise = null;

async function getClient() {
  if (!clientPromise) {
    clientPromise = import(/* @vite-ignore */ SUPABASE_CONFIG.sdkCdn).then(({ createClient }) =>
      createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.publishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    );
  }
  return clientPromise;
}

async function callFunction(name, payload) {
  const res = await fetch(`${SUPABASE_CONFIG.url}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_CONFIG.publishableKey
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export const supabaseAdapter = {
  mode: 'STAGE_B_SUPABASE_LIVE',

  /* ---- Public Notices ---- */
  async listNotices({ category = 'All', includeArchived = false } = {}) {
    const supabase = await getClient();
    let q = supabase
      .from('notices')
      .select('id, title, category, summary, body, notice_date, is_pinned, is_important, is_archived, attachment_path')
      .eq('is_published', true)
      .order('is_pinned', { ascending: false })
      .order('notice_date', { ascending: false });
    if (!includeArchived) q = q.eq('is_archived', false);
    if (category !== 'All') q = q.eq('category', category);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map(n => ({
      id: n.id,
      title: n.title,
      category: n.category,
      summary: n.summary,
      body: n.body,
      date: n.notice_date,
      pinned: n.is_pinned,
      important: n.is_important,
      archived: n.is_archived,
      hasPdf: Boolean(n.attachment_path),
      pdfName: n.attachment_path || ''
    }));
  },

  /* ---- TC Verification (via Edge Function) ---- */
  async verifyTc(tcNumber) {
    const { data } = await callFunction('tc-verify', { tcNumber });
    return data;
  },

  /* ---- Complaints (via Edge Functions) ---- */
  async submitComplaint(payload) {
    const { ok, data } = await callFunction('submit-complaint', payload);
    if (!ok) throw new Error(data?.error || 'Could not submit grievance.');
    return { simulated: false, ref: data.ref, entry: data };
  },

  async trackComplaint(ref, phone = '') {
    const { ok, data } = await callFunction('track-complaint', { ref, phone });
    if (!ok && !data?.found) return { found: false, error: data?.error };
    return data;
  },

  /* ---- Admissions (via Edge Function) ---- */
  async submitAdmission(payload) {
    const { ok, data } = await callFunction('submit-admission', payload);
    if (!ok) throw new Error(data?.error || 'Could not save enquiry.');
    return data;
  },

  /* ---- Public Documents ---- */
  async listDocuments() {
    const supabase = await getClient();
    const { data, error } = await supabase
      .from('documents')
      .select('id, title, category, file_type, storage_path, created_at')
      .eq('is_public', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(d => ({
      id: d.id,
      title: d.title,
      category: d.category,
      type: d.file_type,
      updated: d.created_at.slice(0, 10),
      status: 'Available',
      storagePath: d.storage_path
    }));
  },

  /* ---- Auth ---- */
  async simulateAuthLogin({ username, password }) {
    const supabase = await getClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email: username, password });
    if (error) throw error;
    return { simulated: false, session: data.session, user: data.user, message: 'Signed in successfully.' };
  },

  async signOut() {
    const supabase = await getClient();
    await supabase.auth.signOut();
  },

  async getSession() {
    const supabase = await getClient();
    const { data } = await supabase.auth.getSession();
    return data.session;
  },

  async simulateOtpRequest(email) {
    const supabase = await getClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/forgot-password`
    });
    if (error) throw error;
    return { simulated: false, note: 'Password recovery email sent if account exists.' };
  },

  /* ---- Teacher Registration ---- */
  async simulateTeacherRegistration(payload) {
    const supabase = await getClient();
    const { error } = await supabase.from('teachers').insert({
      full_name: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      department: payload.department,
      qualification: payload.qualification,
      preferred_subjects: payload.subjects,
      preferred_classes: payload.classes,
      approval_status: 'pending',
      is_public_directory: false
    });
    if (error) throw error;
    return { simulated: false, ref: 'SUBMITTED', status: 'Pending Admin Approval', applicant: payload.fullName };
  },

  /* ---- Attendance Draft / Submit ---- */
  async saveAttendanceBatch(records) {
    const supabase = await getClient();
    const { error } = await supabase.from('attendance_records').upsert(records, {
      onConflict: 'student_id,attendance_date'
    });
    if (error) throw error;
    return { ok: true };
  }
};
