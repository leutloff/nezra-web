import type { Language } from "../i18n/language";
import { quickCheckConstants, type QuickCheckConstants } from "./constants";
import { TOLERANCE, type QuickCheckResult } from "./run-quick-check";

/** A result as the screen shows it. Without a result, every value is a dash. */
export interface ResultView {
  /** The total power without its unit, for "9.5 of 44 kW". */
  power: string;
  totalPower: string;
  gridLimit: string;
  chargingWindow: string;
  chargingTime: string;
  weeklyEnergy: string;
  bar: {
    /** Share of the bar that is filled, 0 to 100. */
    fillPercent: number;
    /** Position of the grid limit on the bar, 0 to 100. */
    markerPercent: number;
    isLimitExceeded: boolean;
  };
}

export const NO_VALUE = "–";
/** Joins value and unit, so that no line breaks between them. */
const NO_BREAK_SPACE = "\u00a0";
/** The end of the bar as a multiple of the grid limit. */
const BAR_SCALE = 1.25;

export const LOCALES: Record<Language, string> = { de: "de-DE", en: "en-GB" };

const formats = { de: numberFormats("de"), en: numberFormats("en") };

function numberFormats(language: Language) {
  const locale = LOCALES[language];
  return {
    power: new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    limit: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
    energy: new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }),
  };
}

/** Prepares `result` for display. The rounding never contradicts the decision. */
export function toResultView(
  result: QuickCheckResult | null,
  language: Language,
  constants: QuickCheckConstants = quickCheckConstants,
): ResultView {
  const format = formats[language];
  const limitKw = constants.gridLimitKw.value;
  const gridLimit = withUnit(format.limit.format(limitKw), "kW");
  const markerPercent = 100 / BAR_SCALE;

  if (!result) {
    return {
      power: NO_VALUE,
      totalPower: NO_VALUE,
      gridLimit,
      chargingWindow: NO_VALUE,
      chargingTime: NO_VALUE,
      weeklyEnergy: NO_VALUE,
      bar: { fillPercent: 0, markerPercent, isLimitExceeded: false },
    };
  }

  const isLimitExceeded = result.reasons.includes("GRID_LIMIT_EXCEEDED");
  const power = formatPower(result.totalPowerKw, limitKw, isLimitExceeded, language);
  // At the limit, a floating-point error must not end the bar before the marker.
  const barKw = isLimitExceeded ? Math.max(result.totalPowerKw, limitKw) : result.totalPowerKw;

  return {
    power,
    totalPower: withUnit(power, "kW"),
    gridLimit,
    chargingWindow: formatMinutes(Math.round(result.chargingWindowHours * 60)),
    // Rounded up, so that a time longer than the window is also shown as longer.
    chargingTime: formatMinutes(Math.ceil((result.chargingHoursPerVehicle - TOLERANCE) * 60)),
    weeklyEnergy: withUnit(
      result.weeklyEnergyKwh < 1 ? "< 1" : format.energy.format(result.weeklyEnergyKwh),
      "kWh",
    ),
    bar: {
      fillPercent: Math.min(barKw / (limitKw * BAR_SCALE), 1) * 100,
      markerPercent,
      isLimitExceeded,
    },
  };
}

/**
 * One decimal, but a power below the limit is never shown as the limit. The
 * total power and the power of the fleet both use it, so that they add up.
 */
export function formatPower(
  powerKw: number,
  limitKw: number,
  isLimitExceeded: boolean,
  language: Language,
): string {
  // Eight decimals of the tenths drop floating-point noise before the rounding.
  const rounded = Math.round(Number((powerKw * 10).toFixed(8))) / 10;
  const shown = !isLimitExceeded && rounded >= limitKw ? limitKw - 0.1 : rounded;
  return formats[language].power.format(shown);
}

export function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const parts = [];
  if (hours > 0) parts.push(withUnit(String(hours), "h"));
  if (minutes > 0 || hours === 0) parts.push(withUnit(String(minutes), "min"));
  return parts.join(" ");
}

export function withUnit(value: string, unit: string): string {
  return `${value}${NO_BREAK_SPACE}${unit}`;
}
