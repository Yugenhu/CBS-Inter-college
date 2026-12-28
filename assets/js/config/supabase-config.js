/* ==========================================================================
   CBS Inter College — Supabase Public Frontend Configuration
   IMPORTANT: Only ever put the Project URL and PUBLIC PUBLISHABLE (anon) key
   here. NEVER place SUPABASE_SERVICE_ROLE_KEY or secret keys in frontend code!
   Leave blank to keep Stage A simulation mode active automatically.
   ========================================================================== */

export const SUPABASE_CONFIG = Object.freeze({
  url: '', // e.g. 'https://<your-project-ref>.supabase.co'
  publishableKey: '', // Supabase Publishable / anon key ONLY
  sdkCdn: 'https://esm.sh/@supabase/supabase-js@2.49.1'
});

export function isSupabaseConfigured() {
  return Boolean(
    SUPABASE_CONFIG.url &&
    SUPABASE_CONFIG.publishableKey &&
    /^https:\/\/.+\.supabase\.co$/i.test(SUPABASE_CONFIG.url)
  );
}
