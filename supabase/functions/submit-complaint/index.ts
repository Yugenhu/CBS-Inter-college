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

  try {
    const body = await req.json();
    const name = String(body?.name ?? '').trim();
    const phone = normalizeIndianPhone(body?.phone);
    const emailRaw = String(body?.email ?? '').trim();
    const email = emailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : null;
    const category = String(body?.category ?? '').trim().slice(0, 80);
    const description = String(body?.description ?? '').trim();

    if (name.length < 2 || name.length > 120) return jsonResponse(req, { error: 'Please enter a valid name.' }, 400);
    if (!isValidIndianMobile(phone)) return jsonResponse(req, { error: 'Please enter a valid 10-digit mobile number.' }, 400);
    if (!category) return jsonResponse(req, { error: 'Please select a grievance category.' }, 400);
    if (description.length < 15 || description.length > 2000) {
      return jsonResponse(req, { error: 'Description must be between 15 and 2000 characters.' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const allowed = await checkRateLimit(supabase, req, 'grv', 900, 5);
    if (!allowed) {
      return jsonResponse(req, { error: 'Too many submissions. Please try again later.' }, 429);
    }

    // Duplicate prevention within 2 minutes
    const twoMinAgo = new Date(Date.now() - 120000).toISOString();
    const { data: recent } = await supabase
      .from('complaints')
      .select('reference_no, status, created_at')
      .eq('contact_phone', phone)
      .eq('category', category)
      .gte('created_at', twoMinAgo)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recent) {
      return jsonResponse(req, {
        ref: recent.reference_no,
        status: recent.status,
        submittedAt: recent.created_at,
        duplicatePrevented: true
      }, 200);
    }

    let inserted = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const ref = generateSecureRef('CBS-GRV', 8);
      const { data, error } = await supabase.rpc('submit_complaint_atomic', {
        p_reference_no: ref,
        p_name: name,
        p_phone: phone,
        p_email: email,
        p_category: category,
        p_description: description
      });
      if (!error && Array.isArray(data) && data.length > 0) {
        inserted = data[0];
        break;
      }
      if (error && !String(error.message).toLowerCase().includes('duplicate')) {
        return jsonResponse(req, { error: 'Could not record grievance right now. Please try again.' }, 500);
      }
    }

    if (!inserted) {
      return jsonResponse(req, { error: 'Could not generate a grievance reference. Please retry.' }, 500);
    }

    return jsonResponse(req, {
      ref: inserted.reference_no,
      status: inserted.status,
      submittedAt: inserted.created_at
    }, 201);
  } catch {
    return jsonResponse(req, { error: 'Invalid request payload.' }, 400);
  }
});
