import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Request, Response } from "express";

/**
 * Accesses environment variables safely under node-server runtime environment.
 * Supports standard NEXT_PUBLIC_ prefixes or custom service role variables.
 */
function getServerEnvVar(key: string): string {
  const val = process.env[key] || process.env[`VITE_${key}`];
  return val || "";
}

/**
 * Creates an Express-compatible server-side Supabase client.
 * Uses custom cookie storage that parses existing cookies and writes updated tokens.
 */
export function createExpressSupabaseClient(req: Request, res: Response): SupabaseClient | null {
  const supabaseUrl = getServerEnvVar("NEXT_PUBLIC_SUPABASE_URL") || getServerEnvVar("SUPABASE_URL");
  const supabaseAnonKey = getServerEnvVar("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") || getServerEnvVar("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
      "Express server-side Supabase client initialization skipped: NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are missing."
    );
    return null;
  }

  try {
    return createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          const cookieHeader = req.headers.cookie || "";
          const cookies: Record<string, string> = {};
          cookieHeader.split(";").forEach((cookie) => {
            const parts = cookie.split("=");
            const name = parts[0]?.trim();
            const val = parts.slice(1).join("=").trim();
            if (name) {
              cookies[name] = decodeURIComponent(val);
            }
          });
          return Object.keys(cookies).map((name) => ({
            name,
            value: cookies[name],
          }));
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              const secure = options?.secure ?? req.secure;
              const maxAge = options?.maxAge;
              const domain = options?.domain;
              const opt = {
                httpOnly: options?.httpOnly ?? true,
                secure,
                sameSite: (options?.sameSite as boolean | "lax" | "strict" | "none" | undefined) ?? "lax",
                path: options?.path ?? "/",
                ...(maxAge !== undefined ? { maxAge: maxAge * 1000 } : {}),
                ...(domain ? { domain } : {}),
              };
              res.cookie(name, value, opt);
            });
          } catch (cookieError) {
            // Guard against setting cookies after HTTP headers have been dispatched
            console.debug("Failed to set cookies during server-side cookie delegation:", cookieError);
          }
        },
      },
    });
  } catch (error) {
    console.error("Failed to construct server-side Express Supabase client:", error);
    return null;
  }
}

/**
 * Creates a standard high-privilege service-role Supabase client.
 * Absolutely restricted from being imported or referenced inside any browser bundle.
 */
export function getSupabaseServiceClient(): SupabaseClient | null {
  const supabaseUrl = getServerEnvVar("NEXT_PUBLIC_SUPABASE_URL") || getServerEnvVar("SUPABASE_URL");
  const serviceRoleKey = getServerEnvVar("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    console.warn(
      "Supabase Service Role client initialization skipped: SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL are not configured."
    );
    return null;
  }

  try {
    return createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  } catch (error) {
    console.error("Critical failure during Supabase service-role client creation:", error);
    return null;
  }
}
