import { isSessionRejected } from "./supabase/auth-errors";
import * as queries from "./supabase/quick-checks";
import type { QuickCheckValues, StoredQuickCheck } from "./supabase/quick-checks";
import { createClient } from "./supabase/server";

export type { QuickCheckValues, StoredQuickCheck };

export type QuickCheckStorageError =
  | "unknown_industry"
  | "no_visitor"
  | "not_found"
  | "unavailable";

export type QuickCheckStorageFailure = { ok: false; error: QuickCheckStorageError };

export type QuickCheckSaved = { ok: true; quickCheck: StoredQuickCheck };

const TIMEOUT_MS = 5_000;
const FOREIGN_KEY_VIOLATION = "23503";
const UUID_PATTERN = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Stores a new check for the visitor of the current request. Repeating it with
 * the same key after a lost answer changes this check instead of adding another.
 */
export async function createQuickCheck(
  creationKey: string,
  values: QuickCheckValues,
): Promise<QuickCheckSaved | QuickCheckStorageFailure> {
  return asVisitor<QuickCheckSaved>(async (client, signal) => ({
    ok: true,
    quickCheck: await queries.createQuickCheck(client, creationKey, values, signal),
  }));
}

/** The visitor's most recently changed check, `null` without a check or an identity. */
export async function readLatestQuickCheck(): Promise<
  { ok: true; quickCheck: StoredQuickCheck | null } | { ok: false; error: "unavailable" }
> {
  const answer = await asVisitor(async (client, signal) => ({
    ok: true as const,
    quickCheck: await queries.readLatestQuickCheck(client, signal),
  }));
  if (answer.ok) return answer;
  if (answer.error === "no_visitor") return { ok: true, quickCheck: null };
  return { ok: false, error: "unavailable" };
}

/** Replaces all values of one of the visitor's checks. */
export async function updateQuickCheck(
  id: unknown,
  values: QuickCheckValues,
): Promise<QuickCheckSaved | QuickCheckStorageFailure> {
  return asVisitor<QuickCheckSaved>(async (client, signal) => {
    const quickCheck = isUuid(id)
      ? await queries.updateQuickCheck(client, id, values, signal)
      : null;
    return quickCheck ? { ok: true, quickCheck } : { ok: false, error: "not_found" };
  });
}

/** Deletes one of the visitor's checks permanently. */
export async function deleteQuickCheck(
  id: unknown,
): Promise<{ ok: true } | QuickCheckStorageFailure> {
  return asVisitor(async (client, signal) => {
    const deleted = isUuid(id) && (await queries.deleteQuickCheck(client, id, signal));
    return deleted ? { ok: true } : { ok: false, error: "not_found" };
  });
}

/** Deletes all checks of the visitor permanently. Succeeds without any check or identity too. */
export async function deleteAllQuickChecks(): Promise<
  { ok: true } | { ok: false; error: "unavailable" }
> {
  const answer = await asVisitor<{ ok: true }>(async (client, signal, visitorId) => {
    await queries.deleteAllQuickChecks(client, visitorId, signal);
    return { ok: true };
  });
  if (answer.ok || answer.error === "no_visitor") return { ok: true };
  return { ok: false, error: "unavailable" };
}

/**
 * Runs `action` with the session of the current request and turns every failure
 * into an error code, after at most 5 seconds. Logs the cause of `unavailable`,
 * so that callers can answer without revealing it.
 */
async function asVisitor<Success extends { ok: true }>(
  action: (
    client: Client,
    signal: AbortSignal,
    visitorId: string,
  ) => Promise<Success | QuickCheckStorageFailure>,
): Promise<Success | QuickCheckStorageFailure> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  async function run(): Promise<Success | QuickCheckStorageFailure> {
    const client = await createClient();
    const { data, error } = await client.auth.getClaims();
    if (error && !isSessionRejected(error)) throw error;
    if (!data) return { ok: false, error: "no_visitor" };
    return action(client, signal, data.claims.sub);
  }

  try {
    // Checking the session takes no signal, so it must not be waited for.
    // A query that starts too late fails at once, because its signal is aborted.
    return await Promise.race([run(), rejectOnAbort(signal)]);
  } catch (error) {
    if (violatesForeignKey(error, "quick_checks_industry_id_fkey")) {
      return { ok: false, error: "unknown_industry" };
    }
    // The cleanup removed the identity, but its access token is still valid.
    if (violatesForeignKey(error, "quick_checks_owner_id_fkey")) {
      return { ok: false, error: "no_visitor" };
    }
    console.error("Accessing the quick checks failed:", error);
    return { ok: false, error: "unavailable" };
  }
}

function rejectOnAbort(signal: AbortSignal): Promise<never> {
  return new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
}

function violatesForeignKey(error: unknown, constraint: string): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === FOREIGN_KEY_VIOLATION &&
    error.message.includes(constraint)
  );
}

export function isUuid(id: unknown): id is string {
  return typeof id === "string" && UUID_PATTERN.test(id);
}
