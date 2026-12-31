import type { Industry } from "../lib/backend/industries";
import type { VehicleClassId } from "../lib/quick-check/constants";
import {
  classConsumption,
  emptyFormValues,
  emptyTour,
  fromIndustry,
  isEdited,
  isSameNumber,
  parseNumber,
  type FormValues,
} from "../lib/quick-check/form-values";
import type { QuickCheckField, Tour } from "../lib/quick-check/validate-input";

export interface QuickCheckState {
  /** The chosen industry with the values it had when it filled the form. */
  industry: Industry | null;
  /** Chosen, but waiting for the visitor to confirm that it overwrites the inputs. */
  pendingIndustry: Industry | null;
  values: FormValues;
  /** The fields the visitor has left. Only they show errors. */
  visited: readonly QuickCheckField[];
  /** The visitor's own consumption that a vehicle class replaced. */
  replacedConsumption: string | null;
}

export type QuickCheckAction =
  | { type: "industriesLoaded"; industries: Industry[] | null }
  | { type: "industryChosen"; industry: Industry }
  | { type: "overwriteConfirmed" }
  | { type: "overwriteCancelled" }
  | { type: "tourChanged"; index: number; change: Partial<Tour> }
  | { type: "secondTourAdded" }
  | { type: "secondTourRemoved" }
  | { type: "kmPerDayChanged"; text: string }
  | { type: "workDayToggled"; day: number }
  | { type: "vehicleCountChanged"; text: string }
  | { type: "vehicleClassChosen"; id: VehicleClassId }
  | { type: "consumptionChanged"; text: string }
  | { type: "consumptionReset" }
  | { type: "fieldLeft"; field: QuickCheckField };

const emptyState: QuickCheckState = {
  industry: null,
  pendingIndustry: null,
  values: emptyFormValues,
  visited: [],
  replacedConsumption: null,
};

/** The first industry fills the form; without industries, it is empty. */
export function initialState(industries: Industry[] | null): QuickCheckState {
  return industries?.length ? filledFrom(industries[0]) : emptyState;
}

function filledFrom(industry: Industry): QuickCheckState {
  return { ...emptyState, industry, values: fromIndustry(industry) };
}

export function quickCheckReducer(
  state: QuickCheckState,
  action: QuickCheckAction,
): QuickCheckState {
  const { values } = state;

  function withValues(change: Partial<FormValues>): QuickCheckState {
    return { ...state, values: { ...values, ...change } };
  }

  switch (action.type) {
    case "industriesLoaded":
      return state.industry || isEdited(values, null) ? state : initialState(action.industries);

    case "industryChosen":
      if (action.industry.id === state.industry?.id) return state;
      return isEdited(values, state.industry)
        ? { ...state, pendingIndustry: action.industry }
        : filledFrom(action.industry);

    case "overwriteConfirmed":
      return state.pendingIndustry ? filledFrom(state.pendingIndustry) : state;

    case "overwriteCancelled":
      return { ...state, pendingIndustry: null };

    case "tourChanged":
      return withValues({
        tours: values.tours.map((tour, index) =>
          index === action.index ? { ...tour, ...action.change } : tour,
        ),
      });

    case "secondTourAdded":
      return {
        ...withValues({ tours: [values.tours[0], emptyTour] }),
        visited: withoutSecondTour(state.visited),
      };

    case "secondTourRemoved":
      return {
        ...withValues({ tours: [values.tours[0]] }),
        visited: withoutSecondTour(state.visited),
      };

    case "kmPerDayChanged":
      return withValues({ kmPerDay: action.text });

    case "workDayToggled": {
      const { day } = action;
      const workDays = values.workDays.includes(day)
        ? values.workDays.filter((other) => other !== day)
        : [...values.workDays, day].sort((a, b) => a - b);
      return {
        ...withValues({ workDays }),
        visited: withField(state.visited, "workDaysPerWeek"),
      };
    }

    case "vehicleCountChanged":
      return withValues({ vehicleCount: action.text });

    case "vehicleClassChosen": {
      const consumption = classConsumption(action.id);
      return {
        ...withValues({ vehicleClassId: action.id, consumption }),
        // Otherwise the last own value stays: arrow keys pass through classes.
        replacedConsumption: replacesOwnValue(values, consumption)
          ? values.consumption.trim()
          : state.replacedConsumption,
      };
    }

    case "consumptionChanged":
      return { ...withValues({ consumption: action.text }), replacedConsumption: null };

    case "consumptionReset":
      if (values.vehicleClassId === "") return state;
      return {
        ...withValues({ consumption: classConsumption(values.vehicleClassId) }),
        replacedConsumption: null,
      };

    case "fieldLeft":
      return { ...state, visited: withField(state.visited, action.field) };
  }
}

/** Whether `next` replaces a different number that did not come from a vehicle class. */
function replacesOwnValue({ vehicleClassId, consumption }: FormValues, next: string): boolean {
  return (
    parseNumber(consumption) !== null &&
    !isSameNumber(consumption, next) &&
    (vehicleClassId === "" || !isSameNumber(consumption, classConsumption(vehicleClassId)))
  );
}

function withField(visited: readonly QuickCheckField[], field: QuickCheckField) {
  return visited.includes(field) ? visited : [...visited, field];
}

function withoutSecondTour(visited: readonly QuickCheckField[]) {
  return visited.filter((field) => !field.startsWith("tours.1"));
}
