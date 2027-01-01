import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { bakery, openStartPage, router, switchToEnglish } from "./testing/open-start-page";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("./quick-check-actions", async () => (await import("./testing/fake-backend")).actions);
vi.mock("../lib/backend/visitor", async () => (await import("./testing/fake-backend")).visitor);

const TITLE = "Annahmen und Rechenweg";
const NOTES = [
  "Die gesamte Zeit außerhalb der Touren zählt als Ladezeit, auch die Pause zwischen zwei Touren und Tage ohne Tour. Wenn Sie zwischen zwei Touren nicht laden können, geben Sie eine lange Tour ein.",
  "Das Ergebnis setzt ein Lastmanagement voraus. Es verteilt das Laden aller Fahrzeuge auf die ganze Woche.",
  "Ob die Batterien genug Energie speichern können, prüft der Quick Check nicht.",
];
const CONSTANTS = [
  ["Limit am Netzanschluss", "44 kW", "Fester Wert"],
  ["Ladeleistung pro Fahrzeug", "11 kW", "Fester Wert"],
  ["Grundlast des Gebäudes", "4 kW", "Fester Wert"],
  [
    "Wirkungsgrad beim Laden",
    "90 %",
    "Annahme: Verluste von etwa 5 bis 10 % an einer Wallbox – ADAC (öffnet neuen Tab)",
  ],
];

const text = (element: Element) => element.textContent!.replaceAll("\u00a0", " ");
const opener = (name = TITLE) => screen.getByRole("button", { name });
const dialog = (name = TITLE) => within(screen.getByRole("dialog", { name }));
const section = (name: string) => within(dialog().getByRole("region", { name }));
const items = (name: string) => section(name).getAllByRole("listitem").map(text);
const typeInto = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

/** Name, value and source of every assumption. */
const assumptions = () =>
  section("Annahmen")
    .getAllByRole("term")
    .map((term) => Array.from(term.parentElement!.children, text));

function open(name = TITLE) {
  opener(name).focus();
  fireEvent.click(opener(name));
}

async function close(name = "Schließen") {
  fireEvent.click(screen.getByRole("button", { name }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

afterEach(() => {
  cleanup();
  document.cookie = "nezra-language=; Path=/; Max-Age=0";
});

describe("open and close", () => {
  test.each([
    ["button", () => fireEvent.click(screen.getByRole("button", { name: "Schließen" }))],
    ["Escape key", () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })],
  ])("with the %s, which gives the focus back and keeps the inputs", async (_case, leave) => {
    openStartPage([bakery]);
    typeInto("Anzahl", "4");
    expect(screen.queryByRole("dialog")).toBeNull();

    open();
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Schließen" })),
    );
    act(leave);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener()));
    expect(screen.getByLabelText<HTMLInputElement>("Anzahl").value).toBe("4");
  });
});

describe("assumptions", () => {
  test("lists all five with their sources", () => {
    openStartPage([bakery]);
    open();

    expect(assumptions()).toEqual([
      ...CONSTANTS,
      [
        "Verbrauch",
        "22 kWh/100 km",
        "Wert für Kleintransporter. Annahme: Renault Kangoo E-Tech mit 15,5 und 24,6 kWh/100 km in zwei Berichten – Edison (öffnet neuen Tab), Auto Bild (öffnet neuen Tab)",
      ],
    ]);
  });

  test("publications open in a new tab", () => {
    openStartPage([bakery]);
    open();

    const links = section("Annahmen").getAllByRole<HTMLAnchorElement>("link");
    expect(links.map((link) => [new URL(link.href).hostname, link.target, link.rel])).toEqual([
      ["www.adac.de", "_blank", "noreferrer"],
      ["edison.media", "_blank", "noreferrer"],
      ["www.autobild.de", "_blank", "noreferrer"],
    ]);
  });

  test("an adjusted consumption is the visitor's own value", () => {
    openStartPage([bakery]);
    typeInto("Verbrauch in kWh/100 km", "25");
    open();

    const [, value, source] = assumptions()[4];
    expect(value).toBe("25 kWh/100 km");
    expect(source).toMatch(/^Ihre Eingabe\. Wert für Kleintransporter: 22 kWh\/100 km\. Annahme: /);
  });
});

test("steps, rules and notes", () => {
  openStartPage([bakery]);
  open();

  expect(items("Rechenweg")).toHaveLength(9);
  expect(items("Rechenweg")[0]).toBe(
    "Ladefenster an einem Arbeitstag24 h − 8 h (04:00–12:00)16 h",
  );
  expect(
    section("Rechenweg").getByText(
      "Die Werte sind gerundet. Gerechnet wird mit den genauen Werten.",
    ),
  ).toBeDefined();
  expect(section("Entscheidung").getByText("GO")).toBeDefined();
  expect(items("Entscheidung")).toEqual([
    "Es bleibt Leistung zum Laden40 kWerfüllt",
    "Jedes Fahrzeug lädt innerhalb des Ladefensters eines Arbeitstags2 h 40 min von 16 herfüllt",
    "Der Netzanschluss reicht für die Energie einer ganzen Woche8,4 kW, Limit 44 kWerfüllt",
  ]);
  expect(items("So rechnen wir")).toEqual(NOTES);
});

test("follows a changed input", async () => {
  openStartPage([bakery]);
  open();
  await close();

  typeInto("Anzahl", "28");
  open();

  expect(items("Rechenweg")[4]).toMatch(/^Energie pro Woche28 Fahrzeuge × /);
  expect(items("Rechenweg")[8]).toMatch(/45,1 kW$/);
  expect(items("Entscheidung")[2]).toMatch(/45,1 kW, Limit 44 kWnicht erfüllt$/);
  expect(section("Entscheidung").getByText("NO-GO")).toBeDefined();
});

test("an invalid input leaves only constants and notes", () => {
  openStartPage([bakery]);
  typeInto("Anzahl", "51");
  fireEvent.blur(screen.getByLabelText("Anzahl"));
  expect(screen.queryByRole("dialog")).toBeNull();
  open();

  expect(assumptions()).toEqual([...CONSTANTS, ["Verbrauch", "–"]]);
  const steps = items("Rechenweg");
  expect(steps).toHaveLength(9);
  for (const step of steps) expect(step).toMatch(/^\D+–$/);
  expect(items("Entscheidung")).toEqual([
    "Es bleibt Leistung zum Laden–",
    "Jedes Fahrzeug lädt innerhalb des Ladefensters eines Arbeitstags–",
    "Der Netzanschluss reicht für die Energie einer ganzen Woche–",
  ]);
  expect(section("Entscheidung").getByText("Kein Ergebnis")).toBeDefined();
  expect(
    section("Entscheidung").getByText(
      "Die Werte erscheinen, sobald alle Eingaben vollständig und gültig sind.",
    ),
  ).toBeDefined();
  expect(items("So rechnen wir")).toEqual(NOTES);
});

test("in English", async () => {
  openStartPage([bakery]);
  switchToEnglish();
  open("Assumptions and calculation");

  const content = dialog("Assumptions and calculation");
  expect(content.getAllByRole("heading").map(text)).toEqual([
    "Assumptions and calculation",
    "Assumptions",
    "Calculation",
    "Decision",
    "How we calculate",
  ]);
  const shown = content.getAllByRole("listitem").map(text);
  expect(shown[2]).toBe("Energy from the grid per vehicle and day26.4 kWh ÷ 90%29.33 kWh");
  expect(content.getByRole("link", { name: "ADAC (opens a new tab)" })).toBeDefined();
  expect(text(screen.getByRole("dialog"))).not.toMatch(/Annahme|Fester Wert|erfüllt|Fahrzeug/);
  await close("Close");
});
