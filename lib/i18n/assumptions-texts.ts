import type { AssumptionValues, ConstantId, StepId } from "../quick-check/assumptions-view";
import type { QuickCheckReason } from "../quick-check/run-quick-check";

/** A name for every constant, so that a new one needs a text in every language. */
export type ConstantTexts = Record<ConstantId, string>;

/** A name and a formula for every step of the calculation. */
export type StepTexts = Record<
  StepId,
  { name: string; formula: (values: AssumptionValues) => string }
>;

/** For every reason, the rule that is not met, and the values it compares. */
export type RuleTexts = Record<
  QuickCheckReason,
  { name: string; compared: (values: AssumptionValues) => string }
>;
