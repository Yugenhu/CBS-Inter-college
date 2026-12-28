// CBS Inter College — Complaint Tracking Edge Function (never leaks internal_notes!)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();
    const ref = String(body?.ref ?? '').trim().toUpperCase();
    const phone = String(body?.phone ?? '').replace(/[^0-9]/g, '');
    if (!ref) return jsonResponse(req, { found: false, error: 'Reference number required.' }, 400);
    if (phone.length < 10) return jsonResponse(req, { found: false, error: 'Registered contact phone number is required.' }, 400);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: complaint } = await supabase
      .from('complaints')
      .select('id, reference_no, category, status, public_response, contact_phone, created_at')
      .eq('reference_no', ref)
      .maybeSingle();

    if (!complaint) return jsonResponse(req, { found: false }, 404);
    if (complaint.contact_phone.slice(-10) !== phone.slice(-10)) {
      return jsonResponse(req, { found: false, error: 'Contact number did not match.' }, 403);
    }

    const { data: history } = await supabase
      .from('complaint_status_history')
      .select('status, note, changed_at')
      .eq('complaint_id', complaint.id)
      .order('changed_at', { ascending: true });

    return jsonResponse(req, {
      found: true,
      entry: {
        ref: complaint.reference_no,
        category: complaint.category,
        status: complaint.status,
        response: complaint.public_response ?? 'Awaiting office review.',
        date: complaint.created_at.slice(0, 10),
        timeline: (history ?? []).map((h) => ({
          label: h.status,
          date: h.changed_at.slice(0, 10),
          note: h.note ?? ''
        }))
      }
    });
  } catch {
    return jsonResponse(req, { error: 'Invalid request payload.' }, 400);
  }
});
