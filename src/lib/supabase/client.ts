import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Reusable browser-side Supabase client singleton
let supabaseBrowserInstance: SupabaseClient | null = null;

/**
 * Accesses environment variables safely across browser and potential server contexts.
 * Supports standard NEXT_PUBLIC_ prefixes as well as VITE_ prefix.
 */
function getEnvVar(key: string): string {
  const metaObj = import.meta as unknown as { env?: Record<string, string | undefined> };
  const browserEnv = metaObj.env || {};
  const serverEnv = (process.env || {}) as Record<string, string | undefined>;

  const val = browserEnv[key] || serverEnv[key] || browserEnv[`VITE_${key}`] || serverEnv[`VITE_${key}`];
  return val || "";
}

/**
 * Retrieves the singleton instance of the browser-side Supabase client.
 * Handles missing environment configurations gracefully without throwing hard module compilation/runtime errors.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (supabaseBrowserInstance) {
    return supabaseBrowserInstance;
  }

  const supabaseUrl = getEnvVar("NEXT_PUBLIC_SUPABASE_URL") || getEnvVar("SUPABASE_URL");
  const supabaseAnonKey = getEnvVar("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") || getEnvVar("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
      "Supabase client initialization skipped: NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variables are not set."
    );
    return null;
  }

  try {
    supabaseBrowserInstance = createBrowserClient(supabaseUrl, supabaseAnonKey);
  } catch (error) {
    console.error("Critical error while creating browser Supabase client instance:", error);
    return null;
  }

  return supabaseBrowserInstance;
}

// Export the singleton instance directly for clean general imports
export const supabaseClient: SupabaseClient | null = getSupabaseBrowserClient();
