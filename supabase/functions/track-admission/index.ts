import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  jsonResponse,
  optionsResponse,
  normalizeIndianPhone,
  checkRateLimit
} from '../_shared/utils.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse(req);
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed.' }, 405);

  try {
    const body = await req.json();
    const ref = String(body?.ref ?? '').trim().toUpperCase();
    const phone = normalizeIndianPhone(body?.phone);
    if (!ref || ref.length < 6 || phone.length < 10) {
      return jsonResponse(req, {
        found: false,
        message: 'Enter both your enquiry reference number and registered 10-digit mobile number.'
      }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const allowed = await checkRateLimit(supabase, req, 'trk_adm', 300, 20);
    if (!allowed) {
      return jsonResponse(req, {
        found: false,
        message: 'Too many lookup attempts. Please wait a few minutes.'
      }, 429);
    }

    const { data: adm, error } = await supabase
      .from('admission_applications')
      .select('id, reference_no, status, public_response, parent_phone, created_at, updated_at')
      .eq('reference_no', ref)
      .maybeSingle();

    if (error) {
      return jsonResponse(req, { found: false, message: 'Tracking service is temporarily unavailable.' }, 500);
    }

    // Strict anti-enumeration: identical generic 404 on missing ref OR phone mismatch
    if (!adm || normalizeIndianPhone(adm.parent_phone).slice(-10) !== phone.slice(-10)) {
      return jsonResponse(req, {
        found: false,
        message: 'No enquiry matched the reference number and mobile number provided.'
      }, 404);
    }

    const { data: history } = await supabase
      .from('admission_status_history')
      .select('status, public_note, changed_at')
      .eq('admission_id', adm.id)
      .order('changed_at', { ascending: true });

    // Privacy: NEVER return student/parent personal details or internal notes
    return jsonResponse(req, {
      found: true,
      entry: {
        ref: adm.reference_no,
        status: adm.status,
        publicResponse: adm.public_response || 'Enquiry received. School office will contact you shortly.',
        submittedAt: adm.created_at,
        updatedAt: adm.updated_at,
        timeline: (history ?? []).map((h) => ({
          status: h.status,
          note: h.public_note ?? '',
          date: h.changed_at
        }))
      }
    });
  } catch {
    return jsonResponse(req, { found: false, message: 'Invalid request payload.' }, 400);
  }
});
