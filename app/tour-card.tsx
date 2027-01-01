"use client";

import { useId, type Dispatch } from "react";

import { Button } from "@/components/ui/button";
import { FieldError, FieldLegend, FieldSet } from "@/components/ui/field";

import type { FormValues } from "../lib/quick-check/form-values";
import type { QuickCheckField, Tour } from "../lib/quick-check/validate-input";
import { InputField } from "./input-field";
import { useLanguage } from "./language-provider";
import { NumberedCard } from "./numbered-card";
import type { QuickCheckAction } from "./quick-check-state";

type ErrorFor = (field: QuickCheckField) => string | undefined;

export function TourCard({
  values,
  errorFor,
  dispatch,
}: {
  values: FormValues;
  errorFor: ErrorFor;
  dispatch: Dispatch<QuickCheckAction>;
}) {
  const { t } = useLanguage();
  const hasSecondTour = values.tours.length === 2;

  return (
    <NumberedCard
      number={2}
      heading={t.tour.heading}
      action={
        // One button for both, so that it keeps the keyboard focus.
        <Button
          variant="outline"
          size="sm"
          onClick={() => dispatch({ type: hasSecondTour ? "secondTourRemoved" : "secondTourAdded" })}
        >
          {hasSecondTour ? t.tour.removeSecond : t.tour.addSecond}
        </Button>
      }
    >
      <div className="grid items-start gap-x-4 gap-y-2 sm:grid-cols-2">
        {values.tours.map((tour, index) => (
          <TourTimes
            key={index}
            index={index as 0 | 1}
            tour={tour}
            errorFor={errorFor}
            dispatch={dispatch}
          />
        ))}
        <div className="sm:col-start-1">
          <InputField
            label={t.tour.kmPerDay}
            hint={hasSecondTour ? t.tour.kmCoverBothTours : undefined}
            inputMode="decimal"
            value={values.kmPerDay}
            onValueChange={(text) => dispatch({ type: "kmPerDayChanged", text })}
            onBlur={() => dispatch({ type: "fieldLeft", field: "kmPerDay" })}
            error={errorFor("kmPerDay")}
          />
        </div>
        <WorkDays
          chosen={values.workDays}
          error={errorFor("workDaysPerWeek")}
          onToggle={(day) => dispatch({ type: "workDayToggled", day })}
        />
      </div>
    </NumberedCard>
  );
}

function TourTimes({
  index,
  tour,
  errorFor,
  dispatch,
}: {
  index: 0 | 1;
  tour: Tour;
  errorFor: ErrorFor;
  dispatch: Dispatch<QuickCheckAction>;
}) {
  const { t } = useLanguage();
  const errorId = useId();
  const error = errorFor(`tours.${index}`);

  function timeField(key: keyof Tour) {
    const field = `tours.${index}.${key}` as const;
    return (
      <InputField
        label={t.tour[key]}
        type="time"
        step={300}
        value={tour[key]}
        onValueChange={(time) => dispatch({ type: "tourChanged", index, change: { [key]: time } })}
        onBlur={() => dispatch({ type: "fieldLeft", field })}
        error={errorFor(field)}
        groupErrorId={error && errorId}
      />
    );
  }

  return (
    <FieldSet className="gap-1">
      <FieldLegend variant="label" className="mb-0 text-muted-foreground">
        {t.tour.names[index]}
      </FieldLegend>
      <div className="grid grid-cols-2 items-start gap-2">
        {timeField("start")}
        {timeField("end")}
      </div>
      <FieldError className="text-xs" id={errorId}>{error}</FieldError>
    </FieldSet>
  );
}

function WorkDays({
  chosen,
  error,
  onToggle,
}: {
  chosen: number[];
  error: string | undefined;
  onToggle: (day: number) => void;
}) {
  const { t } = useLanguage();
  const labelId = useId();
  const errorId = useId();

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={error && errorId}
      className="flex flex-col gap-1"
    >
      <span
        id={labelId}
        className={`flex min-h-6 items-center font-medium ${error ? "text-destructive" : ""}`}
      >
        {t.tour.workDays}
      </span>
      {/* `aria-invalid` is not allowed on a group. The frame looks like that of an invalid input. */}
      <div
        data-slot="weekdays"
        className={`grid grid-cols-7 gap-1 ${error ? "rounded-lg outline outline-destructive ring-3 ring-destructive/20" : ""}`}
      >
        {t.tour.weekdays.map(({ short, name }, index) => {
          const day = index + 1;
          const isChosen = chosen.includes(day);
          return (
            <Button
              key={day}
              variant={isChosen ? "default" : "outline"}
              aria-pressed={isChosen}
              aria-label={name}
              onClick={() => onToggle(day)}
              className="px-0"
            >
              {short}
            </Button>
          );
        })}
      </div>
      <FieldError className="text-xs" id={errorId}>{error}</FieldError>
    </div>
  );
}
