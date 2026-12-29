import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "./database.types";
import { readSupabaseEnv } from "./env";

/**
 * Supabase access for server code. Create one client per request and never
 * share it, so that sessions cannot leak between visitors.
 */
export async function createClient() {
  const { url, publishableKey } = readSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Next.js forbids setting cookies while it renders a Server
          // Component. Route handlers and server actions can set them.
        }
      },
    },
  });
}
