import { createClient } from "./supabase/server";

const TIMEOUT_MS = 5_000;

export interface Industry {
  id: number;
  nameDe: string;
  nameEn: string;
}

/**
 * All industries in the order they were added, or `null` if they cannot be
 * loaded. Logs the cause, so that callers can say so without revealing it.
 */
export async function listIndustries(): Promise<Industry[] | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("industries")
      .select("id, nameDe:name_de, nameEn:name_en")
      .order("id")
      // Retries would use up the time limit, and the log would then state a
      // timeout instead of the cause.
      .retry(false)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Loading the industries failed:", error);
    return null;
  }
}
