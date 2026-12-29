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
        error: 'Enter both reference number and registered 10-digit mobile number.'
      }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // V4 Security Fix: added rate limiting
    const allowed = await checkRateLimit(supabase, req, 'trk_grv', 300, 20);
    if (!allowed) {
      return jsonResponse(req, {
        found: false,
        error: 'Too many lookup attempts. Please wait a few minutes.'
      }, 429);
    }

    const { data: complaint, error } = await supabase
      .from('complaints')
      .select('id, reference_no, category, status, public_response, contact_phone, created_at, updated_at')
      .eq('reference_no', ref)
      .maybeSingle();

    if (error) {
      return jsonResponse(req, { found: false, error: 'Tracking service is temporarily unavailable.' }, 500);
    }

    // V4 Security Fix: identical generic 404 for BOTH missing ref and phone mismatch (prevents enumeration)
    if (!complaint || normalizeIndianPhone(complaint.contact_phone).slice(-10) !== phone.slice(-10)) {
      return jsonResponse(req, {
        found: false,
        error: 'No grievance matched the reference number and mobile number provided.'
      }, 404);
    }

    const { data: history } = await supabase
      .from('complaint_status_history')
      .select('status, note, changed_at')
      .eq('complaint_id', complaint.id)
      .order('changed_at', { ascending: true });

    // Privacy: NEVER expose complainant name, phone, email, description or internal notes publicly
    return jsonResponse(req, {
      found: true,
      entry: {
        ref: complaint.reference_no,
        category: complaint.category,
        status: complaint.status,
        response: complaint.public_response || 'Awaiting office review.',
        date: complaint.created_at,
        updatedAt: complaint.updated_at,
        description: 'Verified grievance record (personal details are kept private).',
        timeline: (history ?? []).map((h) => ({
          label: h.status,
          date: h.changed_at,
          note: h.note ?? ''
        }))
      }
    });
  } catch {
    return jsonResponse(req, { found: false, error: 'Invalid request payload.' }, 400);
  }
});
