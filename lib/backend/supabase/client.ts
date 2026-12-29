import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "./database.types";
import { readSupabaseEnv } from "./env";

/** Supabase access for code that runs in the browser. */
export function createClient() {
  const { url, publishableKey } = readSupabaseEnv();
  return createBrowserClient<Database>(url, publishableKey);
}
