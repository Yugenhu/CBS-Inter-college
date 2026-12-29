export const ALLOWED_ORIGINS = [
  'https://cbs-inter-college.eatoniainfotech.workers.dev',
  'http://localhost:8765',
  'http://127.0.0.1:8765'
];

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const extra = (Deno.env.get('ALLOWED_ORIGIN_EXTRA') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const allowed = [...ALLOWED_ORIGINS, ...extra];
  const allowOrigin = allowed.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
    'Content-Type': 'application/json; charset=utf-8'
  };
}

export function jsonResponse(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(req) });
}

export function optionsResponse(req: Request): Response {
  return new Response('ok', { headers: corsHeaders(req) });
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateSecureRef(prefix: string, len = 8): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < len; i++) code += ALPHABET[bytes[i] % ALPHABET.length];
  return `${prefix}-${code}`;
}

export function normalizeIndianPhone(raw: unknown): string {
  const digits = String(raw ?? '').replace(/[^0-9]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function isValidIndianMobile(digits: string): boolean {
  return digits.length >= 10 && digits.length <= 13;
}

export function clientKey(req: Request, bucket: string): string {
  const ip =
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown';
  return `${bucket}:${ip}`;
}

// deno-lint-ignore no-explicit-any
export async function checkRateLimit(supabase: any, req: Request, bucket: string, windowSeconds: number, maxHits: number): Promise<boolean> {
  const key = clientKey(req, bucket);
  const { data, error } = await supabase.rpc('check_rate_limit', {
    p_key: key,
    p_window_seconds: windowSeconds,
    p_max_hits: maxHits
  });
  if (error) return true; // Fail open only on transient RPC hiccup, never break legit users
  return Boolean(data);
}
