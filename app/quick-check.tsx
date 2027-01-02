"use client";

import { useReducer, useState } from "react";

import { Button } from "@/components/ui/button";

import type { Industry } from "../lib/backend/industries";
import type { StoredQuickCheck } from "../lib/backend/quick-checks";
import { quickCheckConstants, withSavedValues } from "../lib/quick-check/constants";
import { toQuickCheckInput } from "../lib/quick-check/form-values";
import { runQuickCheck } from "../lib/quick-check/run-quick-check";
import type {
  QuickCheckError,
  QuickCheckField,
  QuickCheckInput,
} from "../lib/quick-check/validate-input";
import { AssumptionsDialog } from "./assumptions-dialog";
import { IndustryCard } from "./industry-card";
import { useLanguage } from "./language-provider";
import { OverwriteWarning } from "./overwrite-warning";
import {
  initialState,
  quickCheckReducer,
  restoredState,
  type QuickCheckState,
} from "./quick-check-state";
import { ResultCard } from "./result-card";
import { SavingStatus } from "./saving-status";
import { TourCard } from "./tour-card";
import { useSaving, type SavedInputs } from "./use-saving";
import { VehiclesCard } from "./vehicles-card";

/** The inputs of the Quick Check, which are saved on every change, and their result. */
export function QuickCheck({
  industries,
  savedCheck,
  loadingFailed,
  isDeleted,
  onLoadAgain,
  onDeleted,
}: {
  /** `null` when they could not be loaded. */
  industries: Industry[] | null;
  /** The check to start with, `null` for a new one. */
  savedCheck: StoredQuickCheck | null;
  /** Whether there may be a saved check that could not be loaded. */
  loadingFailed: boolean;
  /** Whether the visitor has just deleted their check. */
  isDeleted: boolean;
  onLoadAgain: () => void;
  onDeleted: () => void;
}) {
  const { language, t } = useLanguage();
  const [state, dispatch] = useReducer(quickCheckReducer, null, () =>
    savedCheck ? restoredState(savedCheck, industries, language) : initialState(industries),
  );

  // Trying again brings a new list without mounting the form again.
  const [knownIndustries, setKnownIndustries] = useState(industries);
  if (industries !== knownIndustries) {
    setKnownIndustries(industries);
    dispatch({ type: "industriesLoaded", industries });
  }

  const constants = state.savedConstants
    ? withSavedValues(quickCheckConstants, state.savedConstants)
    : quickCheckConstants;
  const outcome = runQuickCheck(toQuickCheckInput(state.values), constants);
  const errors = outcome.ok ? [] : outcome.errors;

  const saving = useSaving({
    inputs: outcome.ok ? toSavedInputs(outcome.input, state) : null,
    constantsVersion: constants.version,
    isChanged: state.isChanged,
    savedCheckId: savedCheck?.id ?? null,
    onIndustryRejected: (id) => dispatch({ type: "industryRejected", id }),
    onDeleted,
  });

  /** The text of the field's error, once the visitor may see it. */
  function errorFor(field: QuickCheckField): string | undefined {
    const error = errors.find((candidate) => candidate.field === field);
    return error && isVisible(error, state.visited) ? errorText(error) : undefined;
  }

  function errorText({ field, code }: QuickCheckError): string {
    if (code !== "OUT_OF_RANGE") return t.errors[code];
    return t.errors.OUT_OF_RANGE[field as keyof typeof t.errors.OUT_OF_RANGE];
  }

  return (
    <div className="grid gap-3 lg:grid-cols-12">
      {loadingFailed && !state.isChanged && (
        <div role="alert" className="flex flex-wrap items-center gap-2 lg:col-span-12">
          <p>{t.saving.loadingFailed}</p>
          <Button variant="outline" size="sm" onClick={onLoadAgain}>
            {t.saving.retry}
          </Button>
        </div>
      )}
      <div className="flex flex-col gap-2 lg:col-span-7">
        <IndustryCard industries={industries} chosenId={state.industry?.id} dispatch={dispatch} />
        <TourCard values={state.values} errorFor={errorFor} dispatch={dispatch} />
        <VehiclesCard
          values={state.values}
          replacedConsumption={state.replacedConsumption}
          errorFor={errorFor}
          dispatch={dispatch}
        />
      </div>
      <div className="flex flex-col gap-2 lg:col-span-5">
        <ResultCard result={outcome.ok ? outcome.result : null} constants={constants}>
          <AssumptionsDialog outcome={outcome} constants={constants} />
        </ResultCard>
        <SavingStatus saving={saving} isDeleted={isDeleted && !state.isChanged} />
      </div>
      <OverwriteWarning
        open={state.pendingIndustry !== null}
        onConfirm={() => dispatch({ type: "overwriteConfirmed" })}
        onCancel={() => dispatch({ type: "overwriteCancelled" })}
      />
    </div>
  );
}

/** A check stores the days themselves, not only their number. */
function toSavedInputs(
  input: QuickCheckInput,
  { industryId, values }: QuickCheckState,
): SavedInputs {
  return {
    industryId,
    tours: input.tours,
    kmPerDay: input.kmPerDay,
    workDays: values.workDays,
    vehicleCount: input.vehicleCount,
    vehicleClassId: input.vehicleClassId,
    consumptionKwhPer100Km: input.consumptionKwhPer100Km,
  };
}

/** An error of a whole tour is visible once any of the tour times was left. */
function isVisible({ field }: QuickCheckError, visited: readonly QuickCheckField[]): boolean {
  if (field === "tours.0" || field === "tours.1") {
    return visited.some((candidate) => candidate.startsWith("tours."));
  }
  return visited.includes(field);
}
