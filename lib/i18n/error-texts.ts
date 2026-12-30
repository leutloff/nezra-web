import type { QuickCheckErrorCode, QuickCheckField } from "../quick-check/validate-input";

/** The inputs with limits. Their texts name them. */
export type NumberField = Extract<
  QuickCheckField,
  "kmPerDay" | "workDaysPerWeek" | "vehicleCount" | "consumptionKwhPer100Km"
>;

/** A text for every error, so that a new code needs one in every language. */
export type ErrorTexts = Record<Exclude<QuickCheckErrorCode, "OUT_OF_RANGE">, string> & {
  OUT_OF_RANGE: Record<NumberField, string>;
};
