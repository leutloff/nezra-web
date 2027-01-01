import type { Language } from "../i18n/language";
import { quickCheckConstants, type VehicleClassId } from "./constants";
import type { QuickCheckInput, Tour } from "./validate-input";

/** What the visitor typed, as text, so that invalid input stays visible. */
export interface FormValues {
  /** One or two tours. A time that is not filled in completely is empty. */
  tours: Tour[];
  kmPerDay: string;
  /** ISO days in ascending order: 1 is Monday, 7 is Sunday. */
  workDays: number[];
  vehicleCount: string;
  /** Empty until a class is chosen. */
  vehicleClassId: VehicleClassId | "";
  consumption: string;
}

/** The typical values of an industry. */
export type IndustryPreset = Pick<
  QuickCheckInput,
  "tours" | "kmPerDay" | "vehicleCount" | "vehicleClassId"
> & { workDays: number[] };

/** The inputs as they are stored. */
export type StoredInputs = Omit<QuickCheckInput, "workDaysPerWeek"> & { workDays: number[] };

export const emptyTour: Tour = { start: "", end: "" };

export const emptyFormValues: FormValues = {
  tours: [emptyTour],
  kmPerDay: "",
  workDays: [],
  vehicleCount: "",
  vehicleClassId: "",
  consumption: "",
};

export function fromIndustry(preset: IndustryPreset): FormValues {
  return {
    tours: preset.tours,
    kmPerDay: String(preset.kmPerDay),
    workDays: preset.workDays.toSorted((a, b) => a - b),
    vehicleCount: String(preset.vehicleCount),
    vehicleClassId: preset.vehicleClassId,
    consumption: classConsumption(preset.vehicleClassId),
  };
}

/** The inputs of a stored check, with the decimal sign of `language`. */
export function fromStored(check: StoredInputs, language: Language): FormValues {
  const toText = (value: number) =>
    language === "de" ? String(value).replace(".", ",") : String(value);
  return {
    tours: check.tours,
    kmPerDay: toText(check.kmPerDay),
    workDays: check.workDays.toSorted((a, b) => a - b),
    vehicleCount: toText(check.vehicleCount),
    vehicleClassId: check.vehicleClassId,
    consumption: toText(check.consumptionKwhPer100Km),
  };
}

/** The input of `runQuickCheck`, which reports what is missing or invalid. */
export function toQuickCheckInput(values: FormValues) {
  return {
    tours: values.tours,
    kmPerDay: parseNumber(values.kmPerDay),
    workDaysPerWeek: values.workDays.length,
    vehicleCount: parseNumber(values.vehicleCount),
    vehicleClassId: values.vehicleClassId,
    consumptionKwhPer100Km: parseNumber(values.consumption),
  };
}

/**
 * The number in `text`, or `null` if it is none. Accepts a comma or a point
 * before one or two decimals, so "1.000" is no number instead of 1.
 */
export function parseNumber(text: string): number | null {
  const trimmed = text.trim();
  return /^-?\d+([.,]\d{1,2})?$/.test(trimmed) ? Number(trimmed.replace(",", ".")) : null;
}

/** Whether the inputs differ from the preset, or from the empty form without one. */
export function isEdited(values: FormValues, preset: IndustryPreset | null): boolean {
  const original = preset ? fromIndustry(preset) : emptyFormValues;
  return !(
    values.tours.length === original.tours.length &&
    values.tours.every(
      ({ start, end }, index) =>
        start === original.tours[index].start && end === original.tours[index].end,
    ) &&
    isSameNumber(values.kmPerDay, original.kmPerDay) &&
    values.workDays.join() === original.workDays.join() &&
    isSameNumber(values.vehicleCount, original.vehicleCount) &&
    values.vehicleClassId === original.vehicleClassId &&
    isSameNumber(values.consumption, original.consumption)
  );
}

/** Whether the consumption differs from the class value, also if it is invalid. */
export function isConsumptionAdjusted({ vehicleClassId, consumption }: FormValues): boolean {
  return vehicleClassId !== "" && !isSameNumber(consumption, classConsumption(vehicleClassId));
}

/** The consumption of a vehicle class as the form shows it. */
export function classConsumption(id: VehicleClassId): string {
  const vehicleClass = quickCheckConstants.vehicleClasses.find((entry) => entry.id === id);
  if (!vehicleClass) throw new Error(`Unknown vehicle class: ${id}`);
  return String(vehicleClass.consumptionKwhPer100Km);
}

/** Whether both texts mean the same number. Texts that are no number are compared as such. */
export function isSameNumber(a: string, b: string): boolean {
  const number = parseNumber(a);
  return number === null ? a.trim() === b.trim() : number === parseNumber(b);
}
