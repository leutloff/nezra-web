import type { QuickCheckReason } from "../quick-check/run-quick-check";

/** The formatted values a reason can name. */
export interface ReasonValues {
  chargingTime: string;
  chargingWindow: string;
  gridLimit: string;
}

/** A text for every reason, so that a new code needs one in every language. */
export type ReasonTexts = Record<QuickCheckReason, (values: ReasonValues) => string>;
