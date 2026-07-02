import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

/** Cookie-based client for Server Components / Route Handlers on web. */
export async function supabaseServer() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component — middleware refreshes sessions instead.
          }
        },
      },
    }
  );
}

/**
 * Service-role client (server only). Used exclusively for the api_cache table,
 * which has no client RLS policies. Returns null when the key isn't configured
 * so callers can skip caching gracefully.
 */
export function supabaseService(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || key.startsWith("your_")) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Resolve the authenticated user for an API request. Accepts either the web
 * cookie session or an `Authorization: Bearer <jwt>` header (iOS app).
 */
export async function getRequestUser(req: NextRequest): Promise<User | null> {
  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (bearer) {
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    const { data } = await anon.auth.getUser(bearer);
    if (data.user) return data.user;
  }
  const supa = await supabaseServer();
  const { data } = await supa.auth.getUser();
  return data.user;
}
