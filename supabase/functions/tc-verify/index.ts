// CBS Inter College — Public TC Verification Edge Function (minimal non-PII response)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse, clientKey } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();
    const tcNumber = String(body?.tcNumber ?? '').trim().toUpperCase();
    if (!tcNumber || tcNumber.length < 5 || tcNumber.length > 40) {
      return jsonResponse(req, { state: 'invalid', message: 'Enter a valid Transfer Certificate number.' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Rate-limit: 15 lookups per 5-minute window per IP
    const windowStart = new Date(Math.floor(Date.now() / 300000) * 300000).toISOString();
    const rKey = clientKey(req, 'tc');
    const { data: rl } = await supabase.schema('cbs_internal').from('rate_limits')
      .select('hit_count').eq('key', rKey).eq('window_start', windowStart).maybeSingle();
    if ((rl?.hit_count ?? 0) >= 15) {
      return jsonResponse(req, { state: 'rate_limited', message: 'Too many requests. Please wait a few minutes.' }, 429);
    }
    await supabase.schema('cbs_internal').from('rate_limits').upsert(
      { key: rKey, window_start: windowStart, hit_count: (rl?.hit_count ?? 0) + 1 },
      { onConflict: 'key,window_start' }
    );

    const { data: rec, error } = await supabase
      .from('transfer_certificates')
      .select('tc_number, student_name, guardian_name, last_class, session_name, issue_date, status')
      .eq('tc_number', tcNumber)
      .maybeSingle();

    if (error) return jsonResponse(req, { state: 'error', message: 'Verification service error.' }, 500);
    if (!rec) return jsonResponse(req, { state: 'not_found', message: 'No matching certificate found.' }, 404);

    return jsonResponse(req, {
      state: rec.status === 'valid' ? 'valid' : 'invalid_record',
      record: {
        tcNumber: rec.tc_number,
        studentName: rec.student_name,
        fatherName: rec.guardian_name,
        classLastStudied: rec.last_class,
        session: rec.session_name,
        issueDate: rec.issue_date,
        status: rec.status === 'valid' ? 'Valid' : 'Invalid'
      }
    });
  } catch {
    return jsonResponse(req, { state: 'invalid', message: 'Invalid JSON request.' }, 400);
  }
});
