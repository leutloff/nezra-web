import { isAuthApiError } from "@supabase/supabase-js";

import { isSessionRejected } from "./supabase/auth-errors";
import { createClient } from "./supabase/client";

export type VisitorOutcome =
  | { ok: true }
  /** `switched_off`: the backend accepts no new anonymous identities. */
  | { ok: false; error: "unavailable" | "switched_off" };

const TIMEOUT_MS = 5_000;

const unavailable = { ok: false, error: "unavailable" } as const;

let pending: Promise<VisitorOutcome> | undefined;

/**
 * Makes sure this browser has an anonymous identity. Call it in the browser just
 * before saving, never on page load: it creates an identity if there is none.
 * Answers after at most 5 seconds.
 */
export function ensureVisitor(): Promise<VisitorOutcome> {
  // Two saves at the same time must not create two identities. This also holds
  // for a request that is still running after its caller stopped waiting. The
  // client cancels every request, so a later call can start again.
  pending ??= findOrCreateVisitor().finally(() => {
    pending = undefined;
  });
  return Promise.race([pending, timeLimit().then(() => unavailable)]);
}

/**
 * Removes the identity from this browser, also without a connection. Delete the
 * checks first: nobody can access them afterwards.
 */
export async function forgetVisitor(): Promise<{ ok: true } | typeof unavailable> {
  try {
    const { auth } = createClient();
    // Removes the session from the browser before it contacts the server. Only
    // the browser counts here, so an unreachable server is no failure.
    await Promise.race([auth.signOut({ scope: "local" }), timeLimit()]);
    const { data, error } = await auth.getSession();
    if (error) throw error;
    if (data.session) throw new Error("The session is still there.");
    return { ok: true };
  } catch (error) {
    console.error("Removing the visitor identity failed:", error);
    return unavailable;
  }
}

async function findOrCreateVisitor(): Promise<VisitorOutcome> {
  try {
    const { auth } = createClient();
    const { data, error } = await auth.getSession();
    if (data.session) return { ok: true };
    // The session may still be valid. A new identity would lose its checks.
    if (error && !isSessionRejected(error)) throw error;

    const signIn = await auth.signInAnonymously();
    if (isAuthApiError(signIn.error) && signIn.error.code === "anonymous_provider_disabled") {
      return { ok: false, error: "switched_off" };
    }
    if (signIn.error) throw signIn.error;
    return { ok: true };
  } catch (error) {
    console.error("Creating the visitor identity failed:", error);
    return unavailable;
  }
}

function timeLimit(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS));
}
