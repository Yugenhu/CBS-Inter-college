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
    const student = String(body?.student ?? '').trim();
    const parentName = String(body?.parentName ?? '').trim();
    const phone = normalizeIndianPhone(body?.phone);
    const klass = String(body?.klass ?? '').trim().slice(0, 60);
    const session = String(body?.session ?? '2026–27').trim().slice(0, 20);
    const message = String(body?.message ?? '').trim().slice(0, 400) || null;

    if (student.length < 2 || student.length > 90) {
      return jsonResponse(req, { error: 'Please enter a valid student name (2–90 characters).' }, 400);
    }
    if (parentName.length < 2 || parentName.length > 90) {
      return jsonResponse(req, { error: 'Please enter parent or guardian name (2–90 characters).' }, 400);
    }
    if (!isValidIndianMobile(phone)) {
      return jsonResponse(req, { error: 'Please enter a valid 10-digit mobile number.' }, 400);
    }
    if (!klass) {
      return jsonResponse(req, { error: 'Please select applying class.' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const allowed = await checkRateLimit(supabase, req, 'adm', 900, 8);
    if (!allowed) {
      return jsonResponse(req, { error: 'Too many submissions. Please try again in 15 minutes.' }, 429);
    }

    // Duplicate prevention: identical student + phone + class within 2 minutes returns existing ref
    const twoMinAgo = new Date(Date.now() - 120000).toISOString();
    const { data: recent } = await supabase
      .from('admission_applications')
      .select('reference_no, status, created_at')
      .eq('parent_phone', phone)
      .ilike('student_name', student)
      .eq('applying_class', klass)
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

    // Collision-resistant atomic insertion with initial status = 'received'
    let inserted = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const ref = generateSecureRef('CBS-ADM', 8);
      const { data, error } = await supabase.rpc('submit_admission_atomic', {
        p_reference_no: ref,
        p_student_name: student,
        p_parent_name: parentName,
        p_parent_phone: phone,
        p_applying_class: klass,
        p_session_name: session,
        p_message: message
      });
      if (!error && Array.isArray(data) && data.length > 0) {
        inserted = data[0];
        break;
      }
      if (error && !String(error.message).toLowerCase().includes('duplicate')) {
        return jsonResponse(req, { error: 'Unable to save admission enquiry right now. Please try again.' }, 500);
      }
    }

    if (!inserted) {
      return jsonResponse(req, { error: 'Unable to generate a unique reference number. Please retry.' }, 500);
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
