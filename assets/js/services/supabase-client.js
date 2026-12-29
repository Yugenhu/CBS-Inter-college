/* ==========================================================================
   CBS Inter College V3 — Unified Supabase Client & Edge Function Helpers
   Uses ONLY the public Project URL and Publishable Key.
   Authorization & RBAC are ALWAYS verified server-side via PostgreSQL RLS.
   ========================================================================== */

import { SUPABASE_CONFIG } from '../config/supabase-config.js';

let clientPromise = null;

export async function getSupabase() {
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

export async function invokeEdge(name, payload = {}) {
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

/* Server-verified current user profile & role check */
export async function getVerifiedAuthState() {
  const sb = await getSupabase();
  const { data: { session } } = await sb.auth.getSession();
  if (!session?.user) return { authenticated: false };

  const uid = session.user.id;
  const { data: profile } = await sb
    .from('profiles')
    .select('id, full_name, phone, is_active, role_id, roles(code, label)')
    .eq('id', uid)
    .maybeSingle();

  const { data: app } = await sb
    .from('teacher_applications')
    .select('reference_no, approval_status, admin_public_note, designation, qualification, subjects, experience_years, created_at')
    .eq('user_id', uid)
    .maybeSingle();

  return {
    authenticated: true,
    user: session.user,
    emailVerified: Boolean(session.user.email_confirmed_at),
    profile,
    role: profile?.roles?.code || null,
    isActive: Boolean(profile?.is_active),
    application: app || null
  };
}

export async function requireAdminOrRedirect() {
  const state = await getVerifiedAuthState();
  if (!state.authenticated || !state.isActive || state.role !== 'admin') {
    location.replace('/admin/login?reason=' + (state.authenticated ? 'unauthorized' : 'required'));
    return null;
  }
  return state;
}

export async function requireApprovedTeacherOrRedirect() {
  const state = await getVerifiedAuthState();
  if (!state.authenticated) {
    location.replace('/teacher/login?reason=required');
    return null;
  }
  if (state.role === 'admin' && state.isActive) {
    return state;
  }
  if (state.application && state.application.approval_status !== 'approved') {
    return { ...state, blocked: true };
  }
  if (!state.isActive || state.role !== 'teacher') {
    return { ...state, blocked: true };
  }
  return { ...state, blocked: false };
}

export async function signOutAndRedirect(to = '/staff-access') {
  const sb = await getSupabase();
  await sb.auth.signOut();
  location.replace(to);
}

export async function writeAuditLog(action, entityType, entityId = null, metadata = {}) {
  try {
    const sb = await getSupabase();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return;
    await sb.from('audit_logs').insert({
      actor_id: user.id,
      action,
      entity_type: entityType,
      entity_id: entityId ? String(entityId) : null,
      metadata
    });
  } catch { /* non-blocking */ }
}

export async function getPublicSchoolSettings() {
  const sb = await getSupabase();
  const { data } = await sb.from('school_settings').select('*').eq('id', 1).maybeSingle();
  return data;
}
