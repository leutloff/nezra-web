import type { SupabaseClient } from "@supabase/supabase-js";

import type { VehicleClassId } from "../../quick-check/constants";
import type { QuickCheckReason, QuickCheckResult } from "../../quick-check/run-quick-check";
import type { Tour } from "../../quick-check/validate-input";
import type { Database, Tables } from "./database.types";

/** What the app stores: the inputs and the result calculated from them. */
export interface QuickCheckValues {
  /** `null` only when read: the industry was deleted. */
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
  constantsVersion: string;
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

export async function createQuickCheck(
  client: Client,
  values: QuickCheckValues,
  signal: AbortSignal,
): Promise<StoredQuickCheck> {
  const { data } = await client
    .from("quick_checks")
    .insert(toColumns(values))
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
  };
}

function fromRow(row: Tables<"quick_checks">): StoredQuickCheck {
  const tours = [toTour(row.tour_start, row.tour_end)];
  if (row.second_tour_start !== null && row.second_tour_end !== null) {
    tours.push(toTour(row.second_tour_start, row.second_tour_end));
  }
  return {
    id: row.id,
    ownerId: row.owner_id,
    industryId: row.industry_id,
    tours,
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
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** The database returns `06:00:00`, the calculation accepts only `06:00`. */
function toTour(start: string, end: string): Tour {
  return { start: start.slice(0, 5), end: end.slice(0, 5) };
}
