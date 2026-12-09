import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { bookingConfig } from './config';

/** Browser Supabase client using the public anon / publishable key, or null when not configured. */
export function bookingClient(persistSession = false): SupabaseClient | null {
  const cfg = bookingConfig();
  if (!cfg) return null;
  return createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession, autoRefreshToken: persistSession, detectSessionInUrl: persistSession },
  });
}
