import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "./database.types";
import { readSupabaseEnv } from "./env";

const TIMEOUT_MS = 5_000;

/**
 * Supabase access for code that runs in the browser. Cancels every request after
 * 5 seconds, so that one without an answer does not block later attempts.
 */
export function createClient() {
  const { url, publishableKey } = readSupabaseEnv();
  return createBrowserClient<Database>(url, publishableKey, {
    global: { fetch: fetchWithTimeout },
  });
}

function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const timeout = new AbortController();
  // Not cleared with the response, because reading its body can hang too.
  setTimeout(() => timeout.abort(new Error("The request took too long.")), TIMEOUT_MS);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout.signal]) : timeout.signal;
  return fetch(input, { ...init, signal });
}
