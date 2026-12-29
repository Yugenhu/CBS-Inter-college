import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { jsonResponse, optionsResponse, checkRateLimit } from '../_shared/utils.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse(req);
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed.' }, 405);

  try {
    const body = await req.json();
    const ref = String(body?.ref ?? '').trim().toUpperCase();
    const email = String(body?.email ?? '').trim().toLowerCase();
    if (!ref || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse(req, { found: false, message: 'Enter both reference number and registered email.' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const allowed = await checkRateLimit(supabase, req, 'tch_stat', 300, 20);
    if (!allowed) {
      return jsonResponse(req, { found: false, message: 'Too many requests. Please wait a few minutes.' }, 429);
    }

    const { data: app, error } = await supabase
      .from('teacher_applications')
      .select('reference_no, approval_status, admin_public_note, created_at, updated_at, email, user_id, email_verified')
      .eq('reference_no', ref)
      .maybeSingle();

    if (error) {
      return jsonResponse(req, { found: false, message: 'Status service temporarily unavailable.' }, 500);
    }

    // Generic anti-enumeration response
    if (!app || app.email.toLowerCase() !== email) {
      return jsonResponse(req, { found: false, message: 'No matching application found.' }, 404);
    }

    // Sync email_verified flag from Auth if confirmed since registration
    let emailVerified = Boolean(app.email_verified);
    if (!emailVerified && app.user_id) {
      try {
        const { data: authUser } = await supabase.auth.admin.getUserById(app.user_id);
        if (authUser?.user?.email_confirmed_at) {
          emailVerified = true;
          await supabase.from('teacher_applications').update({ email_verified: true }).eq('reference_no', app.reference_no);
        }
      } catch { /* non-blocking */ }
    }

    return jsonResponse(req, {
      found: true,
      application: {
        ref: app.reference_no,
        status: app.approval_status,
        emailVerified,
        note: app.admin_public_note ?? null,
        submittedAt: app.created_at,
        updatedAt: app.updated_at
      }
    });
  } catch {
    return jsonResponse(req, { found: false, message: 'Invalid request payload.' }, 400);
  }
});
