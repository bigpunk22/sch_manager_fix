import type { Request, Response, NextFunction } from "express";
import { createExpressSupabaseClient } from "./server.js";

/**
 * Express middleware that intercept requests to refresh the Supabase user session token.
 * Downstream handlers gain auth context via res.locals.user.
 */
export async function supabaseAuthMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  const supabase = createExpressSupabaseClient(req, res);

  if (!supabase) {
    next();
    return;
  }

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      res.locals.user = null;
    } else {
      res.locals.user = user;
    }
  } catch (error) {
    console.error("An error occurred during session resolution in middleware:", error);
    res.locals.user = null;
  }

  next();
}
