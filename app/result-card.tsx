"use client";

import { useId, type ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";

import type { QuickCheckConstants } from "../lib/quick-check/constants";
import type { QuickCheckResult } from "../lib/quick-check/run-quick-check";
import { toResultView, type ResultView } from "../lib/quick-check/result-view";
import { DecisionBadge } from "./decision-badge";
import { useLanguage } from "./language-provider";

/** The answer of the Quick Check. `result` is `null` while an input is missing or invalid. */
export function ResultCard({
  result,
  constants,
  children,
}: {
  result: QuickCheckResult | null;
  /** The constants of `result`. */
  constants?: QuickCheckConstants;
  /** Stands below the values. */
  children?: ReactNode;
}) {
  const { language, t } = useLanguage();
  const headingId = useId();
  const view = toResultView(result, language, constants);
  const decision = result?.decision ?? "NONE";

  return (
    <Card size="sm" role="region" aria-labelledby={headingId}>
      <CardContent className="flex flex-col gap-4">
        <h2 id={headingId} className="sr-only">
          {t.result.heading}
        </h2>
        <div className="flex flex-col items-center gap-2 text-center">
          {/* Always present and without the values, so that only a new decision is announced. */}
          <p role="status">
            <DecisionBadge
              decision={decision}
              className="gap-2 px-5 py-2 text-3xl [&>svg]:size-8!"
            />
          </p>
          <p>{t.result.sentences[decision]}</p>
        </div>
        {result && result.reasons.length > 0 && (
          <ul className="flex list-disc flex-col gap-1 pl-5">
            {result.reasons.map((reason) => (
              <li key={reason}>{t.result.reasons[reason](view)}</li>
            ))}
          </ul>
        )}
        <PowerBar view={view} />
        <dl className="grid grid-cols-2 gap-2">
          <Value label={t.result.totalPower} value={view.totalPower} />
          <Value label={t.result.chargingWindow} value={view.chargingWindow} />
          <Value label={t.result.chargingTime} value={view.chargingTime} />
          <Value label={t.result.weeklyEnergy} value={view.weeklyEnergy} />
        </dl>
        {children}
      </CardContent>
    </Card>
  );
}

function PowerBar({ view: { power, gridLimit, bar } }: { view: ResultView }) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col gap-2">
      <p className="flex flex-wrap justify-between gap-x-2">
        <span className="font-medium">{t.result.gridPower}</span>
        <span>{t.result.powerOfLimit(power, gridLimit)}</span>
      </p>
      {/* The text above says the same. */}
      <div aria-hidden="true" className="relative">
        <div className="h-3 overflow-hidden rounded-full bg-muted">
          <div
            data-slot="power-bar"
            className={`h-full ${bar.isLimitExceeded ? "bg-destructive" : "bg-primary"}`}
            style={{ width: `${bar.fillPercent}%` }}
          />
        </div>
        <div
          data-slot="limit-marker"
          className="absolute -inset-y-1 w-0.5 bg-foreground"
          style={{ left: `${bar.markerPercent}%` }}
        />
      </div>
    </div>
  );
}

function Value({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col justify-between gap-1 rounded-lg border p-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-lg font-bold">{value}</dd>
    </div>
  );
}
