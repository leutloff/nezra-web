import { isSessionRejected } from "./supabase/auth-errors";
import { createClient } from "./supabase/client";

export type VisitorOutcome = { ok: true } | { ok: false; error: "unavailable" };

let pending: Promise<VisitorOutcome> | undefined;

/**
 * Makes sure this browser has an anonymous identity. Call it in the browser just
 * before saving, never on page load: it creates an identity if there is none.
 */
export function ensureVisitor(): Promise<VisitorOutcome> {
  // Two saves at the same time must not create two identities.
  pending ??= findOrCreateVisitor().finally(() => {
    pending = undefined;
  });
  return pending;
}

async function findOrCreateVisitor(): Promise<VisitorOutcome> {
  try {
    const { auth } = createClient();
    const { data, error } = await auth.getSession();
    if (data.session) return { ok: true };
    // The session may still be valid. A new identity would lose its checks.
    if (error && !isSessionRejected(error)) throw error;

    const signIn = await auth.signInAnonymously();
    if (signIn.error) throw signIn.error;
    return { ok: true };
  } catch (error) {
    console.error("Creating the visitor identity failed:", error);
    return { ok: false, error: "unavailable" };
  }
}
