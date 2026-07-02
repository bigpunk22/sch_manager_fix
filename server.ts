import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";

// Reusable lazy server-side Supabase client initialization
let supabaseServerInstance: any = null;
function getSupabaseServerClient() {
  if (supabaseServerInstance) return supabaseServerInstance;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      supabaseServerInstance = createClient(url, key);
      return supabaseServerInstance;
    } catch (e) {
      console.error("[SupabaseServer] Failed to initialize client:", e);
    }
  }
  return null;
}

/**
 * Enterprise JWT Validation and Tenant Isolation Express Middleware
 */
async function authAndTenantMiddleware(req: any, res: any, next: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Anonymous request rejected: Authorization token is required." });
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json({ message: "Anonymous request rejected: Empty authorization token." });
  }

  try {
    const supabase = getSupabaseServerClient();

    // 1. If we have a real Supabase client and the incoming token is a standard JWT
    if (supabase) {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) {
        return res.status(401).json({ message: `Session validation failed or expired: ${error?.message || "Invalid token"}` });
      }

      // Read tenant membership status from authorized DB users registry
      const { data: dbUser, error: dbError } = await supabase
        .from("users")
        .select("id, school_id, role, status")
        .eq("email", user.email?.trim().toLowerCase())
        .maybeSingle();

      if (dbError) {
        return res.status(500).json({ message: `Membership query error: ${dbError.message}` });
      }

      if (!dbUser) {
        return res.status(403).json({ message: "Access denied: No active school membership profile exists for this account." });
      }

      if (dbUser.status !== "active") {
        return res.status(403).json({ message: "Access denied: Your account profile has been suspended or deactivated." });
      }

      req.user = {
        id: dbUser.id,
        email: user.email,
        role: dbUser.role || "student",
        tenantId: dbUser.school_id,
      };
      return next();
    }

    return res.status(401).json({ message: "Session verification exception: Invalid security session headers." });
  } catch (err: any) {
    console.error("[Auth Middleware Error]", err);
    return res.status(401).json({ message: `Token validation exception: ${err.message}` });
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API ROUTES ---
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
