import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Admin client — bypasses Row Level Security. SERVER ONLY.
 * Only use this in API routes after you've checked who the user is.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
