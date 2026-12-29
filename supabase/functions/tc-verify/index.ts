import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { jsonResponse, optionsResponse, checkRateLimit } from '../_shared/utils.ts';

// V4 Privacy Rule: Public TC verification returns ONLY minimal verification info
// (NO student/guardian names or unrestricted document downloads).
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse(req);
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed.' }, 405);

  try {
    const body = await req.json();
    const tcNumber = String(body?.tcNumber ?? '').trim().toUpperCase();
    if (!tcNumber || tcNumber.length < 5 || tcNumber.length > 40) {
      return jsonResponse(req, {
        state: 'invalid',
        message: 'Enter a valid Transfer Certificate reference number.'
      }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const allowed = await checkRateLimit(supabase, req, 'tc', 300, 15);
    if (!allowed) {
      return jsonResponse(req, {
        state: 'rate_limited',
        message: 'Too many requests. Please wait a few minutes.'
      }, 429);
    }

    const { data: rec, error } = await supabase
      .from('transfer_certificates')
      .select('tc_number, session_name, issue_date, status')
      .eq('tc_number', tcNumber)
      .maybeSingle();

    if (error) {
      return jsonResponse(req, { state: 'error', message: 'Verification service temporarily unavailable.' }, 500);
    }
    if (!rec) {
      return jsonResponse(req, { state: 'not_found', message: 'No matching Transfer Certificate record was found.' }, 404);
    }

    return jsonResponse(req, {
      state: rec.status === 'valid' ? 'valid' : 'revoked',
      record: {
        tcNumber: rec.tc_number,
        status: rec.status === 'valid' ? 'Valid' : 'Revoked',
        session: rec.session_name,
        issueDate: rec.issue_date,
        officeContact: '+91 98382 80008'
      }
    });
  } catch {
    return jsonResponse(req, { state: 'invalid', message: 'Invalid JSON request.' }, 400);
  }
});
