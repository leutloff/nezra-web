"use client";

import { useReducer, useState } from "react";

import type { Industry } from "../lib/backend/industries";
import { toQuickCheckInput } from "../lib/quick-check/form-values";
import { runQuickCheck } from "../lib/quick-check/run-quick-check";
import type { QuickCheckError, QuickCheckField } from "../lib/quick-check/validate-input";
import { AssumptionsDialog } from "./assumptions-dialog";
import { IndustryCard } from "./industry-card";
import { useLanguage } from "./language-provider";
import { OverwriteWarning } from "./overwrite-warning";
import { initialState, quickCheckReducer } from "./quick-check-state";
import { ResultCard } from "./result-card";
import { TourCard } from "./tour-card";
import { VehiclesCard } from "./vehicles-card";

/** The inputs of the Quick Check and their result. `industries` is `null` when they could not be loaded. */
export function QuickCheck({ industries }: { industries: Industry[] | null }) {
  const { t } = useLanguage();
  const [state, dispatch] = useReducer(quickCheckReducer, industries, initialState);

  // Trying again brings a new list without mounting the form again.
  const [knownIndustries, setKnownIndustries] = useState(industries);
  if (industries !== knownIndustries) {
    setKnownIndustries(industries);
    dispatch({ type: "industriesLoaded", industries });
  }

  const outcome = runQuickCheck(toQuickCheckInput(state.values));
  const errors = outcome.ok ? [] : outcome.errors;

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
      <div className="lg:col-span-5">
        <ResultCard result={outcome.ok ? outcome.result : null}>
          <AssumptionsDialog outcome={outcome} />
        </ResultCard>
      </div>
      <OverwriteWarning
        open={state.pendingIndustry !== null}
        onConfirm={() => dispatch({ type: "overwriteConfirmed" })}
        onCancel={() => dispatch({ type: "overwriteCancelled" })}
      />
    </div>
  );
}

/** An error of a whole tour is visible once any of the tour times was left. */
function isVisible({ field }: QuickCheckError, visited: readonly QuickCheckField[]): boolean {
  if (field === "tours.0" || field === "tours.1") {
    return visited.some((candidate) => candidate.startsWith("tours."));
  }
  return visited.includes(field);
}
