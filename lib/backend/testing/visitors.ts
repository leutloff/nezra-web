import { createClient } from "@supabase/supabase-js";
import { inject } from "vitest";

import type { Database } from "../supabase/database.types";

/** Connects to the local Supabase with a session that lives only in memory. */
export function connect(key: string) {
  return createClient<Database>(inject("localBackend").url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type TestClient = ReturnType<typeof connect>;

/** An admin, who bypasses row level security. */
export function connectAdmin(): TestClient {
  return connect(inject("localBackend").secretKey);
}

/** A visitor with a new anonymous identity. Remove it with `deleteVisitors`. */
export async function signInVisitor() {
  const client = connect(inject("localBackend").publishableKey);
  const { data, error } = await client.auth.signInAnonymously();
  if (error) throw error;
  if (!data.user) throw new Error("The sign-in returned no user.");
  return { client, id: data.user.id, user: data.user };
}

/** Deletes the identities and with them their checks. */
export async function deleteVisitors(...ids: string[]) {
  const admin = connectAdmin();
  for (const id of ids) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error && error.status !== 404) throw error;
  }
}
