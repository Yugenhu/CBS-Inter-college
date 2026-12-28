/* ==========================================================================
   CBS Inter College — Unified Service Factory
   Automatically activates SupabaseAdapter when supabase-config.js is filled;
   otherwise stays cleanly on Stage A mockService.
   ========================================================================== */

import { isSupabaseConfigured } from '../config/supabase-config.js';
import { mockService } from './mock-adapter.js';
import { supabaseAdapter } from './supabase-adapter.js';

export const api = isSupabaseConfigured() ? supabaseAdapter : mockService;
export const isLiveBackend = isSupabaseConfigured();
