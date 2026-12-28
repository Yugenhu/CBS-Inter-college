export const ALLOWED_ORIGINS = [
  'https://cbs-inter-college.eatoniainfotech.workers.dev',
  'http://localhost:8765',
  'http://127.0.0.1:8765'
];

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json; charset=utf-8'
  };
}

export function jsonResponse(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders(req) });
}

export function generateRef(prefix: string): string {
  const year = new Date().getUTCFullYear();
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const code = String((buf[0] % 900000) + 100000);
  return `${prefix}-${year}-${code}`;
}

export function clientKey(req: Request, bucket: string): string {
  const ip = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  return `${bucket}:${ip}`;
}
