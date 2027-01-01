import type { SupabaseClient } from "@supabase/supabase-js";

import type { SavedConstants, VehicleClassId } from "../../quick-check/constants";
import type { QuickCheckReason, QuickCheckResult } from "../../quick-check/run-quick-check";
import type { Tour } from "../../quick-check/validate-input";
import type { Database, Tables } from "./database.types";
import { toTours } from "./tours";

/** What the app stores: the inputs, the result calculated from them and the constants used. */
export interface QuickCheckValues extends SavedConstants {
  /** `null` without an industry, also after it was deleted. */
  industryId: number | null;
  /** One or two tours per day. */
  tours: Tour[];
  kmPerDay: number;
  /** ISO days: 1 is Monday, 7 is Sunday. */
  workDays: number[];
  vehicleCount: number;
  vehicleClassId: VehicleClassId;
  consumptionKwhPer100Km: number;
  decision: QuickCheckResult["decision"];
  reasons: QuickCheckReason[];
  /** Not rounded, but Supabase returns numbers with only 15 significant digits. */
  totalPowerKw: number;
}

export interface StoredQuickCheck extends QuickCheckValues {
  id: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

type Client = SupabaseClient<Database>;

// Row level security limits every query to the checks of the client's visitor.
// The functions throw the error of a failed request.

/** Replaces the values instead if the visitor already has a check with this key. */
export async function createQuickCheck(
  client: Client,
  creationKey: string,
  values: QuickCheckValues,
  signal: AbortSignal,
): Promise<StoredQuickCheck> {
  const { data } = await client
    .from("quick_checks")
    .upsert(
      { ...toColumns(values), creation_key: creationKey },
      { onConflict: "owner_id,creation_key" },
    )
    .select()
    .abortSignal(signal)
    .single()
    .throwOnError();
  return fromRow(data);
}

/** The most recently changed check, or `null` if there is none. */
export async function readLatestQuickCheck(
  client: Client,
  signal: AbortSignal,
): Promise<StoredQuickCheck | null> {
  const { data } = await client
    .from("quick_checks")
    .select()
    .order("updated_at", { ascending: false })
    .limit(1)
    // Retries would use up the time limit and hide the cause.
    .retry(false)
    .abortSignal(signal)
    .maybeSingle()
    .throwOnError();
  return data && fromRow(data);
}

/** Replaces all values. Returns `null` if the visitor has no check with this ID. */
export async function updateQuickCheck(
  client: Client,
  id: string,
  values: QuickCheckValues,
  signal: AbortSignal,
): Promise<StoredQuickCheck | null> {
  const { data } = await client
    .from("quick_checks")
    .update(toColumns(values))
    .eq("id", id)
    .select()
    .abortSignal(signal)
    .maybeSingle()
    .throwOnError();
  return data && fromRow(data);
}

/** Returns whether the visitor had a check with this ID. */
export async function deleteQuickCheck(
  client: Client,
  id: string,
  signal: AbortSignal,
): Promise<boolean> {
  const { data } = await client
    .from("quick_checks")
    .delete()
    .eq("id", id)
    .select("id")
    .abortSignal(signal)
    .maybeSingle()
    .throwOnError();
  return data !== null;
}

/** Deletes every check of the given owner. */
export async function deleteAllQuickChecks(
  client: Client,
  ownerId: string,
  signal: AbortSignal,
): Promise<void> {
  await client
    .from("quick_checks")
    .delete()
    .eq("owner_id", ownerId)
    .abortSignal(signal)
    .throwOnError();
}

function toColumns(values: QuickCheckValues) {
  const [tour, secondTour] = values.tours;
  return {
    industry_id: values.industryId,
    tour_start: tour.start,
    tour_end: tour.end,
    // The client leaves out `undefined`, and an update would keep the old tour.
    second_tour_start: secondTour?.start ?? null,
    second_tour_end: secondTour?.end ?? null,
    km_per_day: values.kmPerDay,
    work_days: values.workDays,
    vehicle_count: values.vehicleCount,
    vehicle_class: values.vehicleClassId,
    consumption_kwh_per_100_km: values.consumptionKwhPer100Km,
    decision: values.decision,
    reasons: values.reasons,
    total_power_kw: values.totalPowerKw,
    constants_version: values.constantsVersion,
    grid_limit_kw: values.constantValues.gridLimitKw,
    max_charging_power_per_vehicle_kw: values.constantValues.maxChargingPowerPerVehicleKw,
    base_load_kw: values.constantValues.baseLoadKw,
    charging_efficiency: values.constantValues.chargingEfficiency,
  };
}

function fromRow(row: Tables<"quick_checks">): StoredQuickCheck {
  return {
    id: row.id,
    ownerId: row.owner_id,
    industryId: row.industry_id,
    tours: toTours(row),
    kmPerDay: row.km_per_day,
    workDays: row.work_days,
    vehicleCount: row.vehicle_count,
    vehicleClassId: row.vehicle_class,
    consumptionKwhPer100Km: row.consumption_kwh_per_100_km,
    // The columns are plain text; the app only writes these codes.
    decision: row.decision as StoredQuickCheck["decision"],
    reasons: row.reasons as QuickCheckReason[],
    totalPowerKw: row.total_power_kw,
    constantsVersion: row.constants_version,
    constantValues: {
      gridLimitKw: row.grid_limit_kw,
      maxChargingPowerPerVehicleKw: row.max_charging_power_per_vehicle_kw,
      baseLoadKw: row.base_load_kw,
      chargingEfficiency: row.charging_efficiency,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
