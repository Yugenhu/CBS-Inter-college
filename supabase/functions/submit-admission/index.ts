// CBS Inter College — Admission Enquiry Edge Function (minimal minor info)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse, generateRef, clientKey } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();
    const student = String(body?.student ?? '').trim();
    const parentName = String(body?.parentName ?? '').trim();
    const phone = String(body?.phone ?? '').replace(/[^0-9]/g, '');
    const klass = String(body?.klass ?? '').trim();
    const session = String(body?.session ?? '2026–27').trim();
    const message = String(body?.message ?? '').trim().slice(0, 400) || null;

    if (student.length < 2 || parentName.length < 2 || phone.length < 10 || !klass) {
      return jsonResponse(req, { error: 'Please provide student, parent name, valid phone, and class.' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const windowStart = new Date(Math.floor(Date.now() / 900000) * 900000).toISOString();
    const rKey = clientKey(req, 'adm');
    const { data: rl } = await supabase.schema('cbs_internal').from('rate_limits')
      .select('hit_count').eq('key', rKey).eq('window_start', windowStart).maybeSingle();
    if ((rl?.hit_count ?? 0) >= 8) {
      return jsonResponse(req, { error: 'Rate limit exceeded. Try again later.' }, 429);
    }
    await supabase.schema('cbs_internal').from('rate_limits').upsert(
      { key: rKey, window_start: windowStart, hit_count: (rl?.hit_count ?? 0) + 1 },
      { onConflict: 'key,window_start' }
    );

    const ref = generateRef('CBS-ADM');
    const { error } = await supabase.from('admission_applications').insert({
      reference_no: ref,
      student_name: student,
      parent_name: parentName,
      parent_phone: phone,
      applying_class: klass,
      session_name: session,
      message,
      status: 'new'
    });

    if (error) return jsonResponse(req, { error: 'Unable to save admission enquiry.' }, 500);
    return jsonResponse(req, { ref, status: 'new' }, 201);
  } catch {
    return jsonResponse(req, { error: 'Invalid request payload.' }, 400);
  }
});
