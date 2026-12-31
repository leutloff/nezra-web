import type { VehicleClassId } from "../quick-check/constants";
import type { Tour } from "../quick-check/validate-input";
import { createClient } from "./supabase/server";
import { toTours } from "./supabase/tours";

const TIMEOUT_MS = 5_000;

export interface Industry {
  id: number;
  nameDe: string;
  nameEn: string;
  /** One or two typical tours per day. */
  tours: Tour[];
  /** Per vehicle, all tours together. */
  kmPerDay: number;
  /** ISO days: 1 is Monday, 7 is Sunday. */
  workDays: number[];
  vehicleCount: number;
  vehicleClassId: VehicleClassId;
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
      .select(
        `id, name_de, name_en, tour_start, tour_end, second_tour_start, second_tour_end,
        km_per_day, work_days, vehicle_count, vehicle_class`,
      )
      .order("id")
      // Retries would use up the time limit, and the log would then state a
      // timeout instead of the cause.
      .retry(false)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (error) throw error;
    return data.map((row) => ({
      id: row.id,
      nameDe: row.name_de,
      nameEn: row.name_en,
      tours: toTours(row),
      kmPerDay: row.km_per_day,
      workDays: row.work_days,
      vehicleCount: row.vehicle_count,
      vehicleClassId: row.vehicle_class,
    }));
  } catch (error) {
    console.error("Loading the industries failed:", error);
    return null;
  }
}
