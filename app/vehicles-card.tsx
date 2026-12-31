"use client";

import { RotateCcwIcon } from "lucide-react";
import { useId, useRef, type Dispatch } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import { quickCheckConstants, type VehicleClassId } from "../lib/quick-check/constants";
import {
  isConsumptionAdjusted,
  isSameNumber,
  type FormValues,
} from "../lib/quick-check/form-values";
import type { QuickCheckField } from "../lib/quick-check/validate-input";
import { InputField } from "./input-field";
import { useLanguage } from "./language-provider";
import { NumberedCard } from "./numbered-card";
import type { QuickCheckAction } from "./quick-check-state";

export function VehiclesCard({
  values,
  replacedConsumption,
  errorFor,
  dispatch,
}: {
  values: FormValues;
  replacedConsumption: string | null;
  errorFor: (field: QuickCheckField) => string | undefined;
  dispatch: Dispatch<QuickCheckAction>;
}) {
  const { language, t } = useLanguage();
  const classId = useId();
  const classErrorId = useId();
  const consumptionInput = useRef<HTMLInputElement>(null);
  const classError = errorFor("vehicleClassId");
  // A further class can lead back to the replaced value. Then nothing is lost.
  const isReplaced =
    replacedConsumption !== null && !isSameNumber(replacedConsumption, values.consumption);

  return (
    <NumberedCard number={3} heading={t.vehicles.heading}>
      <div className="grid items-start gap-x-3 gap-y-2 sm:grid-cols-[6rem_1fr_15rem]">
        <InputField
          label={t.vehicles.count}
          inputMode="numeric"
          value={values.vehicleCount}
          onValueChange={(text) => dispatch({ type: "vehicleCountChanged", text })}
          onBlur={() => dispatch({ type: "fieldLeft", field: "vehicleCount" })}
          error={errorFor("vehicleCount")}
        />
        <Field data-invalid={classError !== undefined} className="gap-1">
          <FieldLabel htmlFor={classId} className="min-h-6 items-center">
            {t.vehicles.vehicleClass}
          </FieldLabel>
          <NativeSelect
            id={classId}
            value={values.vehicleClassId}
            onChange={(event) =>
              dispatch({ type: "vehicleClassChosen", id: event.target.value as VehicleClassId })
            }
            onBlur={() => dispatch({ type: "fieldLeft", field: "vehicleClassId" })}
            aria-invalid={classError !== undefined}
            aria-describedby={classError && classErrorId}
          >
            {values.vehicleClassId === "" && (
              <NativeSelectOption value="">{t.vehicles.chooseClass}</NativeSelectOption>
            )}
            {quickCheckConstants.vehicleClasses.map(({ id, label }) => (
              <NativeSelectOption key={id} value={id}>
                {label[language]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError className="text-xs" id={classErrorId}>{classError}</FieldError>
        </Field>
        <InputField
          ref={consumptionInput}
          label={t.vehicles.consumption}
          labelAction={
            isConsumptionAdjusted(values) && (
              <>
                <Badge variant="secondary">{t.vehicles.adjusted}</Badge>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t.vehicles.reset}
                  title={t.vehicles.reset}
                  onClick={() => {
                    dispatch({ type: "consumptionReset" });
                    // The button disappears and would take the focus with it.
                    consumptionInput.current?.focus();
                  }}
                >
                  <RotateCcwIcon />
                </Button>
              </>
            )
          }
          unit="kWh/100 km"
          inputMode="decimal"
          value={values.consumption}
          onValueChange={(text) => dispatch({ type: "consumptionChanged", text })}
          onBlur={() => dispatch({ type: "fieldLeft", field: "consumptionKwhPer100Km" })}
          notice={isReplaced ? t.vehicles.replaced(replacedConsumption) : null}
          error={errorFor("consumptionKwhPer100Km")}
        />
      </div>
    </NumberedCard>
  );
}
