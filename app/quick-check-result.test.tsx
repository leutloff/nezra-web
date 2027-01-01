import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { bakery, industries, openStartPage, router, switchToEnglish } from "./testing/open-start-page";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("./quick-check-actions", async () => (await import("./testing/fake-backend")).actions);
vi.mock("../lib/backend/visitor", async () => (await import("./testing/fake-backend")).visitor);

const WEEKDAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const DASHES = ["–", "–", "–", "–"];

const card = () => within(screen.getByRole("region", { name: /^(Ergebnis|Result)$/ }));
const badge = () => card().getByRole("status");
const texts = (role: string) =>
  card()
    .queryAllByRole(role)
    .map((element) => element.textContent.replaceAll("\u00a0", " "));
/** Total power, charging window, charging time per vehicle and energy per week. */
const values = () => texts("definition");
const reasons = () => texts("listitem");

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
/** Types without leaving the field. */
const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });
const typeInto = (label: string, value: string) => type(screen.getByLabelText(label), value);

function typeTour(tour: 1 | 2, start: string, end: string) {
  const group = within(screen.getByRole("group", { name: `${tour}. Tour` }));
  type(group.getByLabelText("Beginn"), start);
  type(group.getByLabelText("Ende"), end);
}

function fillIn(count: string, start: string, end: string, km: string, consumption: string) {
  typeInto("Anzahl", count);
  typeTour(1, start, end);
  typeInto("Kilometer pro Tag und Fahrzeug", km);
  typeInto("Verbrauch in kWh/100 km", consumption);
}

afterEach(() => {
  cleanup();
  document.cookie = "nezra-language=; Path=/; Max-Age=0";
});

test("the page opens with the result of the first industry", () => {
  openStartPage(industries);

  expect(badge().textContent).toBe("GO");
  expect(values()).toEqual(["8,4 kW", "16 h", "1 h 18 min", "498 kWh"]);
});

describe("live update", () => {
  test("from GO to NO-GO while typing", () => {
    openStartPage([bakery]);
    expect(badge().textContent).toBe("GO");
    expect(values()).toEqual(["8,4 kW", "16 h", "2 h 40 min", "528 kWh"]);

    typeInto("Anzahl", "28");

    expect(badge().textContent).toBe("NO-GO");
    expect(values()[0]).toBe("45,1 kW");
    expect(reasons()).toEqual([
      "Die Gesamtleistung muss unter dem Limit von 44 kW am Netzanschluss bleiben.",
    ]);
  });

  test("weekdays change only power and energy per week", () => {
    openStartPage([bakery]);

    click("Samstag");

    expect(values()).toEqual(["7,4 kW", "16 h", "2 h 40 min", "440 kWh"]);
  });

  test("another industry", () => {
    openStartPage(industries);
    click("Bäckerei");

    click("Metzgerei");

    expect(values()[0]).toBe("7,3 kW");
  });

  test("only a changed decision is announced, by the same element", () => {
    openStartPage([bakery]);
    const status = badge();

    typeInto("Kilometer pro Tag und Fahrzeug", "130");
    expect(values()[0]).not.toBe("8,4 kW");
    expect(badge()).toBe(status);
    expect(status.textContent).toBe("GO");

    typeInto("Anzahl", "50");
    expect(badge()).toBe(status);
    expect(status.textContent).toBe("NO-GO");
  });
});

describe("no result", () => {
  function expectNoResult() {
    expect(badge().textContent).toBe("Kein Ergebnis");
    expect(values()).toEqual(DASHES);
    expect(reasons()).toEqual([]);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  }

  test("for an invalid input, before the visitor leaves the field, until it is corrected", () => {
    openStartPage([bakery]);

    typeInto("Anzahl", "51");
    expectNoResult();
    expect(screen.queryAllByRole("alert")).toEqual([]);

    typeInto("Anzahl", "3");
    expect(badge().textContent).toBe("GO");
    expect(values()[0]).toBe("8,4 kW");
  });

  test("for a second tour until both of its times are valid", () => {
    openStartPage([bakery]);

    click("Zweite Tour hinzufügen");
    expectNoResult();
    typeTour(2, "16:00", "");
    expectNoResult();

    typeTour(2, "16:00", "18:00");
    expect(badge().textContent).toBe("GO");
    expect(values()[1]).toBe("14 h");
  });

  test("without industries until all inputs are filled in", () => {
    openStartPage(null);
    expectNoResult();

    const vehicleClass = screen.getByLabelText("Fahrzeugklasse");
    type(vehicleClass, "compact-van");
    fillIn("3", "04:00", "12:00", "120", "22");
    expectNoResult();
    WEEKDAYS.slice(0, 6).forEach(click);

    expect(badge().textContent).toBe("GO");
    expect(values()).toEqual(["8,4 kW", "16 h", "2 h 40 min", "528 kWh"]);
  });
});

test("switching to English keeps the result and translates texts, numbers and units", () => {
  openStartPage([bakery]);
  click("Sonntag");
  fillIn("1", "06:00", "22:00", "300", "30");
  expect(reasons()).toEqual([
    "Das Ladefenster ist zu kurz: Jedes Fahrzeug braucht 9 h 6 min zum Laden, hat aber nur 8 h Zeit.",
  ]);

  switchToEnglish();

  expect(badge().textContent).toBe("NO-GO");
  expect(card().getByText("The vehicles cannot be charged at the depot this way.")).toBeDefined();
  expect(reasons()).toEqual([
    "The charging window is too short: each vehicle needs 9 h 6 min to charge but has only 8 h.",
  ]);
  expect(values()).toEqual(["16.5 kW", "8 h", "9 h 6 min", "700 kWh"]);
  expect(texts("term")).toEqual([
    "Total power",
    "Charging window",
    "Charging time per vehicle",
    "Energy per week",
  ]);
  expect(card().getByText("16.5 of 44 kW")).toBeDefined();

  fireEvent.change(screen.getByLabelText("Number"), { target: { value: "" } });
  expect(badge().textContent).toBe("No result");
  expect(
    card().getByText("The result appears as soon as all inputs are complete and valid."),
  ).toBeDefined();
});
