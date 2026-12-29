import {
  quickCheckConstants,
  type QuickCheckConstants,
  type VehicleClassId,
} from "./constants";

/** Start and end as `HH:MM`. An end earlier than the start is on the next day. */
export interface Tour {
  start: string;
  end: string;
}

export interface QuickCheckInput {
  /** One or two tours per day. */
  tours: Tour[];
  kmPerDay: number;
  workDaysPerWeek: number;
  vehicleCount: number;
  vehicleClassId: VehicleClassId;
  consumptionKwhPer100Km: number;
}

type TourIndex = 0 | 1;

export type QuickCheckField =
  | keyof QuickCheckInput
  | `tours.${TourIndex}`
  | `tours.${TourIndex}.${keyof Tour}`;

export type QuickCheckErrorCode =
  | "NOT_A_NUMBER"
  | "NOT_A_WHOLE_NUMBER"
  | "OUT_OF_RANGE"
  | "UNKNOWN_VEHICLE_CLASS"
  | "INVALID_TOUR_COUNT"
  | "INVALID_TIME"
  | "INVALID_WINDOW"
  | "OVERLAPPING_TOURS";

export interface QuickCheckError {
  field: QuickCheckField;
  code: QuickCheckErrorCode;
}

export type InputValidation =
  | { ok: true; input: QuickCheckInput }
  | { ok: false; errors: QuickCheckError[] };

export const MINUTES_PER_DAY = 24 * 60;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5][05]$/;

/** Minutes from `from` to the next `to`, both valid `HH:MM` times. */
export function minutesBetween(from: string, to: string): number {
  return (minuteOfDay(to) - minuteOfDay(from) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/** Checks unknown data and returns it with only the known fields, or one error per invalid field. */
export function validateInput(
  data: unknown,
  constants: QuickCheckConstants = quickCheckConstants,
): InputValidation {
  const raw = asRecord(data);
  const errors: QuickCheckError[] = [];

  function readNumber(
    field: keyof QuickCheckInput,
    min: number,
    max: number,
    { whole = false } = {},
  ): number {
    const value = raw[field];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      errors.push({ field, code: "NOT_A_NUMBER" });
      return NaN;
    }
    if (whole && !Number.isInteger(value)) errors.push({ field, code: "NOT_A_WHOLE_NUMBER" });
    else if (value < min || value > max) errors.push({ field, code: "OUT_OF_RANGE" });
    return value;
  }

  const tours = readTours(raw.tours, errors);
  const kmPerDay = readNumber("kmPerDay", 1, 1000);
  const workDaysPerWeek = readNumber("workDaysPerWeek", 1, 7, { whole: true });
  const vehicleCount = readNumber("vehicleCount", 1, 50, { whole: true });
  const vehicleClass = constants.vehicleClasses.find(({ id }) => id === raw.vehicleClassId);
  if (!vehicleClass) errors.push({ field: "vehicleClassId", code: "UNKNOWN_VEHICLE_CLASS" });
  const consumptionKwhPer100Km = readNumber("consumptionKwhPer100Km", 1, 200);

  if (!vehicleClass || errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    input: {
      tours,
      kmPerDay,
      workDaysPerWeek,
      vehicleCount,
      vehicleClassId: vehicleClass.id,
      consumptionKwhPer100Km,
    },
  };
}

/** Adds the errors of the tours to `errors`. The returned tours are valid only without errors. */
function readTours(data: unknown, errors: QuickCheckError[]): Tour[] {
  if (!Array.isArray(data) || data.length < 1 || data.length > 2) {
    errors.push({ field: "tours", code: "INVALID_TOUR_COUNT" });
    return [];
  }

  const errorsBefore = errors.length;
  const tours = Array.from(data, (entry: unknown, position) => {
    const index = position as TourIndex;
    const { start, end } = asRecord(entry);
    const startValid = isTime(start);
    const endValid = isTime(end);
    if (!startValid) errors.push({ field: `tours.${index}.start`, code: "INVALID_TIME" });
    if (!endValid) errors.push({ field: `tours.${index}.end`, code: "INVALID_TIME" });
    if (!startValid || !endValid) return { start: "", end: "" };
    if (start === end) errors.push({ field: `tours.${index}`, code: "INVALID_WINDOW" });
    return { start, end };
  });

  if (errors.length === errorsBefore && tours.length === 2 && !hasTwoBreaks(tours[0], tours[1])) {
    errors.push({ field: "tours.1", code: "OVERLAPPING_TOURS" });
  }
  return tours;
}

/** Compares minutes after the start of the first tour, like the database constraint of NZR-18. */
function hasTwoBreaks(first: Tour, second: Tour): boolean {
  const firstEnd = minutesBetween(first.start, first.end);
  const secondStart = minutesBetween(first.start, second.start);
  const secondEnd = minutesBetween(first.start, second.end);
  return firstEnd < secondStart && secondStart < secondEnd;
}

function isTime(value: unknown): value is string {
  return typeof value === "string" && TIME_PATTERN.test(value);
}

function minuteOfDay(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function asRecord(data: unknown): Record<string, unknown> {
  return typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
}
