"use server";

import {
  createQuickCheck as storeQuickCheck,
  deleteAllQuickChecks as removeAllQuickChecks,
  deleteQuickCheck as removeQuickCheck,
  readLatestQuickCheck as loadLatestQuickCheck,
  updateQuickCheck as replaceQuickCheck,
  type QuickCheckSaved,
  type QuickCheckStorageFailure,
  type QuickCheckValues,
} from "../lib/backend/quick-checks";
import { quickCheckConstants, valuesOf } from "../lib/quick-check/constants";
import { runQuickCheck } from "../lib/quick-check/run-quick-check";
import type { QuickCheckError } from "../lib/quick-check/validate-input";

// Anyone can call these functions with any data, so every argument is unknown.
// The inputs are those of `runQuickCheck`, plus `industryId` (`null` for none) and
// with `workDays` (1 for Monday to 7 for Sunday) in place of `workDaysPerWeek`.

type SaveError = QuickCheckError | { field: "workDays"; code: "INVALID_WORK_DAYS" };

type SaveFailure =
  | QuickCheckStorageFailure
  | { ok: false; error: "invalid_input"; errors: SaveError[] };

/** Calculates and stores a new check. Call `ensureVisitor()` in the browser first. */
export async function createQuickCheck(inputs: unknown): Promise<QuickCheckSaved | SaveFailure> {
  const evaluation = evaluate(inputs);
  return evaluation.ok ? storeQuickCheck(evaluation.values) : evaluation;
}

/** The visitor's most recently changed check, or `null` if there is none. */
export async function readLatestQuickCheck() {
  return loadLatestQuickCheck();
}

/** Replaces all inputs of a check and calculates its result again. */
export async function updateQuickCheck(
  id: unknown,
  inputs: unknown,
): Promise<QuickCheckSaved | SaveFailure> {
  const evaluation = evaluate(inputs);
  return evaluation.ok ? replaceQuickCheck(id, evaluation.values) : evaluation;
}

/** Deletes a check permanently. */
export async function deleteQuickCheck(id: unknown) {
  return removeQuickCheck(id);
}

/** Deletes all checks of the visitor permanently. Call `forgetVisitor()` in the browser afterwards. */
export async function deleteAllQuickChecks() {
  return removeAllQuickChecks();
}

/** Validates the inputs and calculates their result, ignoring any submitted one. */
function evaluate(data: unknown): { ok: true; values: QuickCheckValues } | SaveFailure {
  const inputs: Record<string, unknown> =
    typeof data === "object" && data !== null ? { ...data } : {};
  const { industryId, workDays } = inputs;
  const validWorkDays = isWorkDays(workDays) ? workDays : undefined;

  const outcome = runQuickCheck(
    { ...inputs, workDaysPerWeek: validWorkDays?.length },
    quickCheckConstants,
  );
  if (!outcome.ok || !validWorkDays) {
    const errors = outcome.ok ? [] : outcome.errors;
    return {
      ok: false,
      error: "invalid_input",
      errors: errors.map((error) =>
        error.field === "workDaysPerWeek"
          ? { field: "workDays", code: "INVALID_WORK_DAYS" }
          : error,
      ),
    };
  }
  // The database finds out whether an industry with this ID exists.
  // A missing ID stays an error, so that no caller drops the industry by mistake.
  if (industryId !== null && !isId(industryId)) return { ok: false, error: "unknown_industry" };

  const { input, result } = outcome;
  return {
    ok: true,
    values: {
      industryId,
      tours: input.tours,
      kmPerDay: input.kmPerDay,
      workDays: validWorkDays,
      vehicleCount: input.vehicleCount,
      vehicleClassId: input.vehicleClassId,
      consumptionKwhPer100Km: input.consumptionKwhPer100Km,
      decision: result.decision,
      reasons: result.reasons,
      totalPowerKw: result.totalPowerKw,
      constantsVersion: result.constantsVersion,
      constantValues: valuesOf(quickCheckConstants),
    },
  };
}

/** 1 to 7 different ISO days. */
function isWorkDays(data: unknown): data is number[] {
  return (
    Array.isArray(data) &&
    data.length > 0 &&
    new Set(data).size === data.length &&
    data.every((day) => Number.isInteger(day) && day >= 1 && day <= 7)
  );
}

function isId(data: unknown): data is number {
  return typeof data === "number" && Number.isSafeInteger(data) && data > 0;
}
