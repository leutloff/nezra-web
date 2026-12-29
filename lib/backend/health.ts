import { createClient } from "./supabase/server";

const TIMEOUT_MS = 5_000;

/**
 * Whether the app can query the backend's database. Logs the cause if not, so
 * that callers can answer without revealing it.
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .rpc("health_check")
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (error) throw error;
    if (data !== "ok") throw new Error("health_check returned an unexpected value.");
    return true;
  } catch (error) {
    console.error("Backend health check failed:", error);
    return false;
  }
}
