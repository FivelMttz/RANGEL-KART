/**
 * RANGEL KART — Online backend configuration.
 *
 * Everything related to the online rooms lives here. The game UI never exposes
 * Supabase fields: if `SUPABASE` is filled in, Supabase Realtime Broadcast is used
 * automatically for all rooms. Otherwise the bundled WebSocket relay (`server/relay.mjs`)
 * or the local BroadcastChannel fallback is used.
 *
 * The Supabase anon key is a PUBLIC key (it is shipped to every browser); row level
 * security still applies server-side. Never put the service_role key here.
 *
 * You can also override without touching this file:
 *   - query string:  ?supabase_url=https://xxx.supabase.co&supabase_key=eyJ...
 *   - window globals: window.RANGEL_SUPABASE_URL / window.RANGEL_SUPABASE_KEY
 */

export interface SupabaseBackendConfig {
  /** Project URL: `https://xxxx.supabase.co` (also accepts a full realtime ws URL). */
  url: string;
  /** Supabase anon (public) API key. */
  anonKey: string;
  /** Optional: override heartbeat/timeout (ms). */
  timeoutMs?: number;
}

/** Supabase project credentials. Empty url/anonKey = Supabase disabled. */
export const SUPABASE: SupabaseBackendConfig = {
  url: 'https://aoikqvdudrbaasclaetq.supabase.co',
  anonKey: 'sb_publishable_0Fx6y_UCu-t6iqhyPxfyxw_krJxaYMA',
};

/** Reads the effective Supabase config (compile-time constant + URL/global overrides). */
export function resolveSupabaseConfig(): SupabaseBackendConfig | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const url =
      params.get('supabase_url')?.trim() ||
      (window as unknown as { RANGEL_SUPABASE_URL?: string }).RANGEL_SUPABASE_URL?.trim() ||
      SUPABASE.url.trim();
    const anonKey =
      params.get('supabase_key')?.trim() ||
      (window as unknown as { RANGEL_SUPABASE_KEY?: string }).RANGEL_SUPABASE_KEY?.trim() ||
      SUPABASE.anonKey.trim();
    if (url && anonKey) {
      return { url, anonKey, timeoutMs: SUPABASE.timeoutMs };
    }
  } catch {
    // Ignore access errors and fall back to the compile-time config
    if (SUPABASE.url && SUPABASE.anonKey) return { ...SUPABASE };
  }
  return null;
}

/** True when Supabase is configured for online rooms. */
export function isSupabaseConfigured(): boolean {
  return resolveSupabaseConfig() !== null;
}
