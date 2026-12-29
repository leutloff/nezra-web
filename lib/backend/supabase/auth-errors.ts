import { isAuthRetryableFetchError, type AuthError } from "@supabase/supabase-js";

/** Whether the session itself is invalid, not just impossible to check right now. */
export function isSessionRejected(error: AuthError): boolean {
  if (isAuthRetryableFetchError(error)) return false;
  return error.status === undefined || (error.status < 500 && error.status !== 429);
}
