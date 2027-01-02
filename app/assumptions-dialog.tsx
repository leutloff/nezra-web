"use client";

import { CircleCheckIcon, CircleXIcon, ExternalLinkIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import {
  toAssumptionsView,
  type AssumptionsView,
  type SourceView,
} from "../lib/quick-check/assumptions-view";
import type { QuickCheckConstants } from "../lib/quick-check/constants";
import { NO_VALUE } from "../lib/quick-check/result-view";
import type { QuickCheckOutcome } from "../lib/quick-check/run-quick-check";
import { DecisionBadge } from "./decision-badge";
import { useLanguage } from "./language-provider";

/** The button that opens the explanation of `outcome`, and the explanation. */
export function AssumptionsDialog({
  outcome,
  constants,
}: {
  outcome: QuickCheckOutcome;
  /** The constants of `outcome`. */
  constants?: QuickCheckConstants;
}) {
  const { language, t } = useLanguage();
  const titleId = useId();
  const view = toAssumptionsView(outcome, language, constants);

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="link" className="self-center" />}>
        {t.assumptions.title}
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 p-0 sm:max-w-2xl"
      >
        <div className="flex items-center justify-between gap-2 border-b p-4">
          <DialogTitle id={titleId} className="text-lg">
            {t.assumptions.title}
          </DialogTitle>
          <DialogClose render={<Button variant="outline" size="sm" />}>
            {t.assumptions.close}
          </DialogClose>
        </div>
        {/* Focusable, so that the arrow keys scroll it. */}
        <div
          role="region"
          aria-labelledby={titleId}
          tabIndex={0}
          className="flex min-h-0 flex-col gap-6 overflow-y-auto rounded-b-xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          <Assumptions view={view} />
          <Steps view={view} />
          <Rules view={view} />
          <Section heading={t.assumptions.headings.notes}>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {t.assumptions.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="text-base font-medium">
        {heading}
      </h3>
      {children}
    </section>
  );
}

function Assumptions({ view: { constants, consumption } }: { view: AssumptionsView }) {
  const { t } = useLanguage();

  return (
    <Section heading={t.assumptions.headings.assumptions}>
      <dl className="flex flex-col divide-y">
        {constants.map(({ id, value, source }) => (
          <Assumption key={id} name={t.assumptions.constants[id]} value={value}>
            <SourceText source={source} />
          </Assumption>
        ))}
        <Assumption name={t.assumptions.consumption} value={consumption?.value ?? NO_VALUE}>
          {consumption && (
            <>
              {consumption.isAdjusted
                ? t.assumptions.ownValue(consumption.vehicleClass, consumption.classValue)
                : t.assumptions.classValue(consumption.vehicleClass)}{" "}
              <SourceText source={consumption.source} />
            </>
          )}
        </Assumption>
      </dl>
    </Section>
  );
}

function Assumption({
  name,
  value,
  children,
}: {
  name: string;
  value: string;
  /** The source of the value. */
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-4 py-2">
      <dt>{name}</dt>
      <dd className="text-right font-bold">{value}</dd>
      {children && <dd className="col-span-2 text-xs text-muted-foreground">{children}</dd>}
    </div>
  );
}

function SourceText({ source: { text, references } }: { source: SourceView }) {
  const { t } = useLanguage();

  return (
    <>
      {text}
      {references.map(({ name, url }, index) => (
        <span key={url}>
          {index === 0 ? " – " : ", "}
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="text-primary"
          >
            <span className="underline underline-offset-3">{name}</span>{" "}
            <span className="sr-only">({t.assumptions.opensNewTab})</span>
            <ExternalLinkIcon aria-hidden="true" className="ml-0.5 inline size-3" />
          </a>
        </span>
      ))}
    </>
  );
}

function Steps({ view: { steps, values } }: { view: AssumptionsView }) {
  const { t } = useLanguage();

  return (
    <Section heading={t.assumptions.headings.steps}>
      <ol className="flex list-decimal flex-col gap-2 pl-5">
        {steps.map((id) => {
          const { name, formula } = t.assumptions.steps[id];
          return (
            <li key={id}>
              <p>{name}</p>
              {values ? (
                <p className="flex flex-wrap justify-between gap-x-4">
                  <span className="text-muted-foreground">{formula(values)}</span>
                  <span className="ml-auto font-bold">{values[id]}</span>
                </p>
              ) : (
                <p className="text-right font-bold">{NO_VALUE}</p>
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted-foreground">{t.assumptions.rounding}</p>
    </Section>
  );
}

function Rules({ view: { decision, rules, values } }: { view: AssumptionsView }) {
  const { t } = useLanguage();

  return (
    <Section heading={t.assumptions.headings.decision}>
      <DecisionBadge decision={decision} className="gap-1.5 px-3 py-1 text-base [&>svg]:size-5!" />
      {decision === "NONE" && <p>{t.assumptions.noResult}</p>}
      <ul className="flex flex-col gap-2">
        {rules.map(({ id, isMet }) => {
          const { name, compared } = t.assumptions.rules[id];
          return (
            <li key={id}>
              <p>{name}</p>
              {values ? (
                <p className="flex flex-wrap justify-between gap-x-4">
                  <span className="text-muted-foreground">{compared(values)}</span>
                  <RuleState isMet={isMet === true} />
                </p>
              ) : (
                <p className="text-right font-bold">{NO_VALUE}</p>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function RuleState({ isMet }: { isMet: boolean }) {
  const { t } = useLanguage();
  const Icon = isMet ? CircleCheckIcon : CircleXIcon;

  return (
    <span
      className={`ml-auto flex items-center gap-1 font-bold ${isMet ? "text-primary" : "text-destructive"}`}
    >
      <Icon aria-hidden="true" className="size-4" />
      {isMet ? t.assumptions.met : t.assumptions.notMet}
    </span>
  );
}
