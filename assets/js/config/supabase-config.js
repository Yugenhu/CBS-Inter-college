/* ==========================================================================
   CBS Inter College — Supabase Public Frontend Configuration (LIVE)
   Contains ONLY the public Project URL and modern Publishable Key.
   NO secret or service_role keys exist anywhere in frontend code.
   All database access is protected by PostgreSQL Row Level Security (RLS).
   ========================================================================== */

export const SUPABASE_CONFIG = Object.freeze({
  url: 'https://ystwnwcrzqrfaepxrhmp.supabase.co',
  publishableKey: 'sb_publishable_Bc0MuRqVjbWWJQ6rlKglug_-JYaYIZu',
  sdkCdn: 'https://esm.sh/@supabase/supabase-js@2.49.1'
});

export function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_CONFIG.url &&
    SUPABASE_CONFIG.publishableKey &&
    /^https:\/\/.+\.supabase\.co$/i.test(SUPABASE_CONFIG.url)
  );
}
