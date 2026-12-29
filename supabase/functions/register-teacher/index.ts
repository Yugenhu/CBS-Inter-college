import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  jsonResponse,
  optionsResponse,
  generateSecureRef,
  normalizeIndianPhone,
  isValidIndianMobile,
  checkRateLimit
} from '../_shared/utils.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse(req);
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed.' }, 405);

  let createdUserId: string | null = null;
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  try {
    const body = await req.json();
    const fullName = String(body?.fullName ?? '').trim();
    const email = String(body?.email ?? '').trim().toLowerCase();
    const phone = normalizeIndianPhone(body?.phone);
    const designation = String(body?.designation ?? '').trim().slice(0, 80);
    const qualification = String(body?.qualification ?? '').trim().slice(0, 140);
    const subjects = String(body?.subjects ?? '').trim().slice(0, 140);
    const experienceYears = String(body?.experienceYears ?? '').trim().slice(0, 60) || null;
    const password = String(body?.password ?? '');

    if (fullName.length < 2 || fullName.length > 120) return jsonResponse(req, { error: 'Enter full name.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonResponse(req, { error: 'Enter a valid email address.' }, 400);
    if (!isValidIndianMobile(phone)) return jsonResponse(req, { error: 'Enter a valid 10-digit mobile number.' }, 400);
    if (!designation || !qualification || !subjects) {
      return jsonResponse(req, { error: 'Complete designation, qualifications and subjects.' }, 400);
    }
    if (password.length < 8) return jsonResponse(req, { error: 'Password must be at least 8 characters.' }, 400);

    const allowed = await checkRateLimit(supabase, req, 'reg_tch', 900, 5);
    if (!allowed) {
      return jsonResponse(req, { error: 'Too many registration attempts. Try again later.' }, 429);
    }

    // Check duplicate existing application before touching Auth
    const { data: existingApp } = await supabase
      .from('teacher_applications')
      .select('reference_no, approval_status')
      .eq('email', email)
      .maybeSingle();

    if (existingApp) {
      return jsonResponse(req, {
        error: 'An application with this email already exists. Use Check Application Status to view progress.'
      }, 409);
    }

    // Create restricted auth user WITHOUT any profile or staff role
    const { data: created, error: authErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: false,
      user_metadata: { full_name: fullName }
    });

    if (authErr || !created?.user) {
      const msg = String(authErr?.message ?? '').toLowerCase();
      return jsonResponse(req, {
        error: msg.includes('already') ? 'An account with this email already exists.' : 'Unable to complete registration right now.'
      }, 400);
    }
    createdUserId = created.user.id;

    // Best-effort verification email trigger (requires SMTP configured in Supabase Auth)
    try {
      await supabase.auth.resend({ type: 'signup', email });
    } catch {
      /* SMTP may not be configured yet; admin approval remains mandatory */
    }

    const ref = generateSecureRef('CBS-TCH', 8);
    const { error: appErr } = await supabase.from('teacher_applications').insert({
      reference_no: ref,
      user_id: createdUserId,
      full_name: fullName,
      email,
      phone,
      designation,
      qualification,
      subjects,
      experience_years: experienceYears,
      email_verified: false,
      approval_status: 'pending_approval'
    });

    if (appErr) {
      // V4 Fix: Roll back auth user so no orphan accounts are left behind
      await supabase.auth.admin.deleteUser(createdUserId);
      createdUserId = null;
      return jsonResponse(req, { error: 'Registration record could not be saved. Please try again.' }, 500);
    }

    await supabase.from('notifications').insert({
      recipient_role: 'admin',
      title: 'New Teacher Application',
      message: `${fullName} (${designation}) submitted application ${ref}.`,
      link_path: '/admin/dashboard#approvals'
    });

    return jsonResponse(req, {
      ref,
      status: 'pending_approval',
      submittedAt: new Date().toISOString()
    }, 201);
  } catch {
    if (createdUserId) {
      try { await supabase.auth.admin.deleteUser(createdUserId); } catch { /* ignore */ }
    }
    return jsonResponse(req, { error: 'Invalid registration payload.' }, 400);
  }
});
