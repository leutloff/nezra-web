import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { quickCheckConstants } from "../lib/quick-check/constants";
import { runQuickCheck, type QuickCheckResult } from "../lib/quick-check/run-quick-check";
import { LanguageProvider } from "./language-provider";
import { ResultCard } from "./result-card";

const GO = "Die Fahrzeuge können in der verfügbaren Zeit im Depot geladen werden.";
const NO_GO = "Die Fahrzeuge können so nicht im Depot geladen werden.";
const NO_RESULT = "Das Ergebnis erscheint, sobald alle Eingaben vollständig und gültig sind.";
const GRID_LIMIT =
  "Die Gesamtleistung muss unter dem Limit von 44 kW am Netzanschluss bleiben.";
const WINDOW =
  "Das Ladefenster ist zu kurz: Jedes Fahrzeug braucht 9 h 6 min zum Laden, hat aber nur 8 h Zeit.";
const NO_CAPACITY =
  "Das Gebäude braucht bereits die gesamte Leistung des Netzanschlusses. Zum Laden bleibt nichts übrig.";

function calculate(
  vehicleCount: number,
  [start, end]: [string, string],
  kmPerDay: number,
  consumptionKwhPer100Km: number,
  workDaysPerWeek = 7,
  baseLoad = quickCheckConstants.baseLoadKw.value,
): QuickCheckResult {
  const outcome = runQuickCheck(
    {
      tours: [{ start, end }],
      kmPerDay,
      workDaysPerWeek,
      vehicleCount,
      vehicleClassId: "compact-van",
      consumptionKwhPer100Km,
    },
    {
      ...quickCheckConstants,
      baseLoadKw: { ...quickCheckConstants.baseLoadKw, value: baseLoad },
    },
  );
  if (!outcome.ok) throw new Error(`unexpected errors: ${JSON.stringify(outcome.errors)}`);
  return outcome.result;
}

const bakery = () => calculate(3, ["04:00", "12:00"], 120, 22, 6);

/** What the card shows for `result`, with normal spaces. */
function show(result: QuickCheckResult | null) {
  render(
    <LanguageProvider initialLanguage="de">
      <ResultCard result={result} />
    </LanguageProvider>,
  );
  const card = screen.getByRole("region", { name: "Ergebnis" });
  const texts = (role: string) =>
    within(card)
      .queryAllByRole(role)
      .map((element) => element.textContent.replaceAll("\u00a0", " "));
  const bar = card.querySelector<HTMLElement>('[data-slot="power-bar"]')!;
  const marker = card.querySelector<HTMLElement>('[data-slot="limit-marker"]')!;
  return {
    card,
    badge: texts("status"),
    reasons: texts("listitem"),
    values: Object.fromEntries(
      texts("term").map((label, index) => [label, texts("definition")[index]]),
    ),
    bar: {
      width: parseFloat(bar.style.width),
      isRed: bar.classList.contains("bg-destructive"),
      marker: parseFloat(marker.style.left),
    },
  };
}

afterEach(cleanup);

test("GO", () => {
  const { card, badge, reasons, values, bar } = show(bakery());

  expect(badge).toEqual(["GO"]);
  expect(within(card).getByText(GO)).toBeDefined();
  expect(reasons).toEqual([]);
  expect(values).toEqual({
    Gesamtleistung: "8,4 kW",
    Ladefenster: "16 h",
    "Ladezeit pro Fahrzeug": "2 h 40 min",
    "Energie pro Woche": "528 kWh",
  });
  expect(within(card).getByText("8,4 von 44 kW")).toBeDefined();
  expect(bar.width).toBeLessThan(bar.marker);
  expect(bar.isRed).toBe(false);
});

describe("NO-GO", () => {
  test.each<[string, () => QuickCheckResult, string[]]>([
    ["the grid limit", () => calculate(10, ["07:00", "17:00"], 250, 26), [GRID_LIMIT]],
    ["the charging window", () => calculate(1, ["06:00", "22:00"], 300, 30), [WINDOW]],
    [
      "the capacity",
      () => calculate(3, ["04:00", "12:00"], 120, 22, 6, 44),
      [NO_CAPACITY, GRID_LIMIT],
    ],
    ["two reasons", () => calculate(10, ["06:00", "22:00"], 300, 30), [WINDOW, GRID_LIMIT]],
  ])("because of %s", (_name, result, expected) => {
    const { card, badge, reasons, values } = show(result());

    expect(badge).toEqual(["NO-GO"]);
    expect(within(card).getByText(NO_GO)).toBeDefined();
    expect(reasons).toEqual(expected);
    expect(Object.values(values)).not.toContain("–");
    expect(card.textContent).not.toMatch(/[A-Z]_[A-Z]/);
  });
});

test("no result keeps the labels with a dash and an empty bar", () => {
  const { card, badge, reasons, values, bar } = show(null);

  expect(badge).toEqual(["Kein Ergebnis"]);
  expect(within(card).getByText(NO_RESULT)).toBeDefined();
  expect(reasons).toEqual([]);
  expect(values).toEqual({
    Gesamtleistung: "–",
    Ladefenster: "–",
    "Ladezeit pro Fahrzeug": "–",
    "Energie pro Woche": "–",
  });
  expect(within(card).getByText("– von 44 kW")).toBeDefined();
  expect(bar).toMatchObject({ width: 0, isRed: false });
});

describe("the bar", () => {
  test("ends at the marker and is red at the limit", () => {
    const { card, bar } = show(calculate(4, ["08:00", "22:00"], 300, 30));

    expect(within(card).getByText("44,0 von 44 kW")).toBeDefined();
    expect(bar).toEqual({ width: 80, isRed: true, marker: 80 });
  });

  test("is full beyond the scale", () => {
    const { card, bar } = show({
      ...bakery(),
      decision: "NO_GO",
      reasons: ["GRID_LIMIT_EXCEEDED"],
      totalPowerKw: 129,
    });

    expect(within(card).getByText("129,0 von 44 kW")).toBeDefined();
    expect(bar).toMatchObject({ width: 100, isRed: true });
  });

  test("is not red when only the charging window is too short", () => {
    expect(show(calculate(1, ["06:00", "22:00"], 300, 30)).bar.isRed).toBe(false);
  });
});

test("the decision has an icon, so that it does not depend on the color", () => {
  const icons = [bakery(), calculate(10, ["07:00", "17:00"], 250, 26), null].map((result) => {
    const icon = within(show(result).card).getByRole("status").querySelector("svg")!;
    const shape = icon.innerHTML;
    cleanup();
    return shape;
  });
  expect(new Set(icons).size).toBe(3);
});
