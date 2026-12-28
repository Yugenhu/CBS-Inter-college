// CBS Inter College — Grievance Submission Edge Function
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse, generateRef, clientKey } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();
    const name = String(body?.name ?? '').trim();
    const phone = String(body?.phone ?? '').replace(/[^0-9]/g, '');
    const email = String(body?.email ?? '').trim() || null;
    const category = String(body?.category ?? '').trim();
    const description = String(body?.description ?? '').trim();

    if (name.length < 2 || name.length > 120) return jsonResponse(req, { error: 'Valid name is required.' }, 400);
    if (phone.length < 10 || phone.length > 13) return jsonResponse(req, { error: 'Valid phone number is required.' }, 400);
    if (!category) return jsonResponse(req, { error: 'Category is required.' }, 400);
    if (description.length < 15 || description.length > 2000) return jsonResponse(req, { error: 'Description must be 15–2000 characters.' }, 400);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Rate-limit: 5 submissions per 15-minute window per IP
    const windowStart = new Date(Math.floor(Date.now() / 900000) * 900000).toISOString();
    const rKey = clientKey(req, 'grv');
    const { data: rl } = await supabase.schema('cbs_internal').from('rate_limits')
      .select('hit_count').eq('key', rKey).eq('window_start', windowStart).maybeSingle();
    if ((rl?.hit_count ?? 0) >= 5) {
      return jsonResponse(req, { error: 'Too many submissions. Please try again later.' }, 429);
    }
    await supabase.schema('cbs_internal').from('rate_limits').upsert(
      { key: rKey, window_start: windowStart, hit_count: (rl?.hit_count ?? 0) + 1 },
      { onConflict: 'key,window_start' }
    );

    const ref = generateRef('CBS-GRV');
    const { data: inserted, error } = await supabase
      .from('complaints')
      .insert({
        reference_no: ref,
        complainant_name: name,
        contact_phone: phone,
        contact_email: email,
        category,
        description,
        status: 'received'
      })
      .select('id, reference_no, status, created_at')
      .single();

    if (error) return jsonResponse(req, { error: 'Could not record grievance.' }, 500);

    await supabase.from('complaint_status_history').insert({
      complaint_id: inserted.id,
      status: 'received',
      note: 'Grievance received by CBS Inter College office queue.'
    });

    return jsonResponse(req, { simulated: false, ref: inserted.reference_no, status: inserted.status }, 201);
  } catch {
    return jsonResponse(req, { error: 'Invalid request payload.' }, 400);
  }
});
