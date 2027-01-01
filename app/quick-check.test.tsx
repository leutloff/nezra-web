import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import {
  bakery,
  butcher,
  careService,
  clickToRefresh,
  craftTrades,
  industries,
  openStartPage,
  router,
  switchToEnglish,
} from "./testing/open-start-page";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("./quick-check-actions", async () => (await import("./testing/fake-backend")).actions);
vi.mock("../lib/backend/visitor", async () => (await import("./testing/fake-backend")).visitor);

const WEEKDAYS = [
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
  "Sonntag",
];
const ADD = "Zweite Tour hinzufügen";
const REMOVE = "Zweite Tour entfernen";
const RESET = "Auf Klassenwert zurücksetzen";
const NOT_A_NUMBER = /^Bitte geben Sie eine Zahl ein/;

const button = (name: string) => screen.getByRole("button", { name });
const queryButton = (name: string) => screen.queryByRole("button", { name });
const isPressed = (name: string) => button(name).getAttribute("aria-pressed") === "true";
const input = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

const km = () => input("Kilometer pro Tag und Fahrzeug");
const count = () => input("Anzahl");
const vehicleClass = () => screen.getByLabelText<HTMLSelectElement>("Fahrzeugklasse");
const consumption = () => input("Verbrauch in kWh/100 km");
const vehicles = () => screen.getByRole("region", { name: /^(Fahrzeuge|Vehicles)$/ });
const notice = () => within(vehicles()).getByRole("status");
const isHighlighted = () => consumption().hasAttribute("data-highlighted");

/** Start and end of the first (0) or second (1) tour. */
function times(tour: 0 | 1) {
  const group = within(screen.getByRole("group", { name: `${tour + 1}. Tour` }));
  return {
    start: group.getByLabelText<HTMLInputElement>("Beginn"),
    end: group.getByLabelText<HTMLInputElement>("Ende"),
  };
}

function type(element: HTMLElement, value: string) {
  fireEvent.change(element, { target: { value } });
}

function typeAndLeave(element: HTMLElement, value: string) {
  type(element, value);
  fireEvent.blur(element);
}

const choose = (name: string) => fireEvent.click(button(name));
const chooseClass = (name: string) => {
  const option = within(vehicleClass()).getByRole<HTMLOptionElement>("option", { name });
  type(vehicleClass(), option.value);
};

function shownValues() {
  const second = screen.queryByRole("group", { name: "2. Tour" });
  return {
    tours: (second ? ([0, 1] as const) : ([0] as const)).map((tour) => {
      const { start, end } = times(tour);
      return [start.value, end.value];
    }),
    km: km().value,
    workDays: WEEKDAYS.filter(isPressed),
    count: count().value,
    vehicleClass: vehicleClass().selectedOptions[0].textContent,
    consumption: consumption().value,
  };
}

const errors = () => screen.queryAllByRole("alert").map((alert) => alert.textContent);

/** The texts that assistive technology reads with the element. */
function descriptionOf(element: HTMLElement) {
  return (element.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent)
    .join(" ");
}

const careServiceValues = {
  tours: [
    ["06:00", "10:00"],
    ["16:00", "20:00"],
  ],
  km: "80",
  workDays: WEEKDAYS,
  count: "5",
  vehicleClass: "Kleinwagen",
  consumption: "16",
};
const bakeryValues = {
  tours: [["04:00", "12:00"]],
  km: "120",
  workDays: WEEKDAYS.slice(0, 6),
  count: "3",
  vehicleClass: "Kleintransporter",
  consumption: "22",
};
const butcherValues = {
  tours: [["06:00", "14:00"]],
  km: "100",
  workDays: WEEKDAYS.slice(0, 6),
  count: "2",
  vehicleClass: "Kühltransporter",
  consumption: "30",
};

afterEach(() => {
  cleanup();
  router.refresh.mockReset();
  document.cookie = "nezra-language=; Path=/; Max-Age=0";
});

describe("filling from an industry", () => {
  test("the first industry is chosen when the page opens", () => {
    openStartPage(industries);

    expect(isPressed("Pflegedienst")).toBe(true);
    expect(isPressed("Bäckerei")).toBe(false);
    expect(shownValues()).toEqual(careServiceValues);
    expect(errors()).toEqual([]);
  });

  test("the bakery fills all inputs", () => {
    openStartPage(industries);

    choose("Bäckerei");

    expect(shownValues()).toEqual(bakeryValues);
    expect(isPressed("Bäckerei")).toBe(true);
    expect(isPressed("Pflegedienst")).toBe(false);
  });

  test("an industry with two tours fills both", () => {
    openStartPage([bakery, careService]);

    choose("Pflegedienst");

    expect(shownValues()).toEqual(careServiceValues);
  });

  test("errors of the previous inputs do not come back", () => {
    openStartPage([bakery, butcher]);
    typeAndLeave(km(), "");
    choose("Metzgerei");
    choose("Überschreiben");

    type(km(), "");

    expect(errors()).toEqual([]);
  });
});

describe("tour", () => {
  test("weekdays are chosen one by one", () => {
    openStartPage([craftTrades]);

    choose("Samstag");
    choose("Montag");

    expect(shownValues().workDays).toEqual(WEEKDAYS.slice(1, 6));
  });

  test("a tour may cross midnight", () => {
    openStartPage([bakery]);

    typeAndLeave(times(0).start, "22:00");
    typeAndLeave(times(0).end, "02:00");

    expect(shownValues().tours).toEqual([["22:00", "02:00"]]);
    expect(errors()).toEqual([]);
  });

  test("times have 5-minute steps", () => {
    openStartPage([bakery]);

    expect(times(0).start.type).toBe("time");
    expect(times(0).start.step).toBe("300");
  });

  test("a second tour starts empty, also after errors in an earlier one", () => {
    openStartPage([bakery]);
    choose(ADD);
    typeAndLeave(times(1).start, "");
    typeAndLeave(times(1).end, "");
    expect(errors()).toHaveLength(2);
    choose(REMOVE);

    choose(ADD);

    expect(shownValues().tours).toEqual([
      ["04:00", "12:00"],
      ["", ""],
    ]);
    expect(errors()).toEqual([]);
    expect(button(REMOVE)).toBeDefined();
    expect(queryButton(ADD)).toBeNull();
  });

  test("the second tour can be removed", () => {
    openStartPage([careService]);
    expect(descriptionOf(km())).toBe("Für beide Touren zusammen");

    choose(REMOVE);

    expect(shownValues().tours).toEqual([["06:00", "10:00"]]);
    expect(button(ADD)).toBeDefined();
    expect(queryButton(REMOVE)).toBeNull();
    expect(descriptionOf(km())).toBe("");
  });
});

describe("vehicles", () => {
  test("offers all classes in both languages", () => {
    openStartPage([bakery]);
    const names = () => Array.from(vehicleClass().options, (option) => option.textContent);

    expect(names()).toEqual(["Kleinwagen", "Kleintransporter", "Transporter", "Kühltransporter"]);
    switchToEnglish();
    expect(
      Array.from(
        screen.getByLabelText<HTMLSelectElement>("Vehicle class").options,
        (option) => option.textContent,
      ),
    ).toEqual(["Small car", "Compact van", "Large van", "Refrigerated van"]);
  });

  test("another class sets the consumption", () => {
    openStartPage([bakery]);
    type(consumption(), "25");

    chooseClass("Transporter");

    expect(consumption().value).toBe("26");
    expect(screen.queryByText("angepasst")).toBeNull();
    expect(queryButton(RESET)).toBeNull();
  });

  test("an adjusted consumption has a badge and can be reset", () => {
    openStartPage([bakery]);
    expect(screen.queryByText("angepasst")).toBeNull();

    type(consumption(), "25");
    expect(screen.getByText("angepasst")).toBeDefined();

    choose(RESET);
    expect(consumption().value).toBe("22");
    expect(document.activeElement).toBe(consumption());
    expect(screen.queryByText("angepasst")).toBeNull();
    expect(queryButton(RESET)).toBeNull();
  });

  test("an empty consumption can be reset", () => {
    openStartPage([bakery]);
    typeAndLeave(consumption(), "");
    expect(errors()).toHaveLength(1);

    choose(RESET);

    expect(consumption().value).toBe("22");
    expect(errors()).toEqual([]);
  });
});

describe("notice about a replaced consumption", () => {
  const NOTICE = "Auf Klassenwert gesetzt, vorher 25";

  function replace25() {
    openStartPage([bakery]);
    type(consumption(), "25");
    vehicleClass().focus();
    chooseClass("Transporter");
  }

  test("names the adjusted value and leaves the focus alone", () => {
    openStartPage([bakery]);
    const status = notice();
    expect(status.textContent).toBe("");

    type(consumption(), "25");
    vehicleClass().focus();
    chooseClass("Transporter");

    expect(consumption().value).toBe("26");
    expect(isHighlighted()).toBe(true);
    // The same element as before, so that screen readers announce the text.
    expect(notice()).toBe(status);
    expect(status.textContent).toBe(NOTICE);
    expect(descriptionOf(consumption())).toBe(NOTICE);
    expect(document.activeElement).toBe(vehicleClass());
  });

  test("does not appear for a class value", () => {
    openStartPage([bakery]);

    chooseClass("Transporter");

    expect(consumption().value).toBe("26");
    expect(isHighlighted()).toBe(false);
    expect(notice().textContent).toBe("");
  });

  test("keeps the value over several class changes", () => {
    replace25();

    chooseClass("Kühltransporter");

    expect(consumption().value).toBe("30");
    expect(isHighlighted()).toBe(true);
    expect(notice().textContent).toBe(NOTICE);
  });

  test("disappears with the next edit", () => {
    replace25();

    type(consumption(), "27");

    expect(isHighlighted()).toBe(false);
    expect(notice().textContent).toBe("");
  });

  test("disappears with a reset, which needs an edit first", () => {
    replace25();
    type(consumption(), "27");

    choose(RESET);

    expect(consumption().value).toBe("26");
    expect(notice().textContent).toBe("");
  });

  test("disappears with another industry", () => {
    openStartPage([bakery, butcher]);
    type(consumption(), "25");
    chooseClass("Transporter");

    choose("Metzgerei");
    choose("Überschreiben");

    expect(isHighlighted()).toBe(false);
    expect(notice().textContent).toBe("");
  });

  test("does not appear if the value stays the same", () => {
    openStartPage([bakery]);
    type(consumption(), "26,0");

    chooseClass("Transporter");

    expect(consumption().value).toBe("26");
    expect(isHighlighted()).toBe(false);
    expect(notice().textContent).toBe("");
  });

  test("is hidden while the class value equals the replaced one", () => {
    openStartPage([bakery]);
    type(consumption(), "26");
    chooseClass("Kühltransporter");
    expect(notice().textContent).toBe("Auf Klassenwert gesetzt, vorher 26");

    chooseClass("Transporter");

    expect(notice().textContent).toBe("");
    expect(isHighlighted()).toBe(false);
  });

  test("is translated", () => {
    replace25();

    switchToEnglish();

    expect(notice().textContent).toBe("Set to class value, previously 25");
  });

  test.each(["", "12a", "1.000"])("does not appear for %j", (text) => {
    openStartPage([bakery]);
    type(consumption(), text);

    chooseClass("Transporter");

    expect(consumption().value).toBe("26");
    expect(isHighlighted()).toBe(false);
    expect(notice().textContent).toBe("");
  });

  test("appears for a number entered without a previous class", () => {
    openStartPage(null);
    type(consumption(), "22");

    chooseClass("Transporter");

    expect(isHighlighted()).toBe(true);
    expect(notice().textContent).toBe("Auf Klassenwert gesetzt, vorher 22");
  });
});

describe("number format", () => {
  test.each(["22,5", "22.5"])("%s is valid in both languages", (text) => {
    openStartPage([bakery]);

    typeAndLeave(consumption(), text);

    expect(errors()).toEqual([]);
    switchToEnglish();
    expect(errors()).toEqual([]);
    expect(input("Consumption in kWh/100 km").value).toBe(text);
  });

  test("a thousands separator is an error", () => {
    openStartPage([bakery]);

    typeAndLeave(km(), "1.000");

    expect(descriptionOf(km())).toMatch(NOT_A_NUMBER);
    expect(km().value).toBe("1.000");
  });
});

describe("errors", () => {
  test("appear after leaving the field and disappear with a valid value", () => {
    openStartPage([bakery]);

    type(count(), "51");
    expect(errors()).toEqual([]);

    fireEvent.blur(count());
    expect(descriptionOf(count())).toBe("Bitte geben Sie 1 bis 50 Fahrzeuge ein.");
    expect(count().getAttribute("aria-invalid")).toBe("true");
    expect(count().value).toBe("51");

    type(count(), "50");
    expect(errors()).toEqual([]);
    expect(count().getAttribute("aria-invalid")).toBe("false");
  });

  test.each<[string, () => HTMLElement, string, RegExp]>([
    ["half a vehicle", count, "2,5", /ganze Zahl/],
    ["text", count, "12a", NOT_A_NUMBER],
    ["too many kilometers", km, "1001", /1 bis 1000/],
    ["negative kilometers", km, "-5", /1 bis 1000/],
    ["too much consumption", consumption, "201", /1 bis 200/],
    ["no consumption", consumption, "", NOT_A_NUMBER],
  ])("%s", (_case, field, text, error) => {
    openStartPage([bakery]);

    typeAndLeave(field(), text);

    expect(descriptionOf(field())).toMatch(error);
    expect(errors()).toHaveLength(1);
  });

  test("a time outside the 5-minute steps", () => {
    openStartPage([bakery]);

    typeAndLeave(times(0).start, "04:03");

    expect(descriptionOf(times(0).start)).toBe(
      "Bitte geben Sie eine Uhrzeit in 5-Minuten-Schritten ein.",
    );
    expect(descriptionOf(times(0).end)).toBe("");
    expect(times(0).start.value).toBe("04:03");
  });

  test("a start equal to the end", () => {
    openStartPage([bakery]);

    type(times(0).end, "04:00");
    expect(errors()).toEqual([]);
    fireEvent.blur(times(0).end);

    const error = "Beginn und Ende müssen sich unterscheiden.";
    expect(errors()).toEqual([error]);
    expect(descriptionOf(times(0).start)).toBe(error);
    expect(descriptionOf(times(0).end)).toBe(error);
  });

  test("tours without a break", () => {
    openStartPage([careService]);

    typeAndLeave(times(1).start, "09:00");

    const error = "Zwischen den Touren muss jeweils eine Pause liegen.";
    expect(errors()).toEqual([error]);
    expect(descriptionOf(times(1).start)).toBe(error);
    expect(descriptionOf(times(0).start)).toBe("");
  });

  test("no weekday", () => {
    openStartPage([{ ...bakery, workDays: [1] }]);

    choose("Montag");

    expect(shownValues().workDays).toEqual([]);
    expect(descriptionOf(screen.getByRole("group", { name: "Wochentage" }))).toBe(
      "Bitte wählen Sie mindestens einen Wochentag.",
    );
    choose("Sonntag");
    expect(errors()).toEqual([]);
  });
});

describe("the red frame", () => {
  /** The labels of all fields and groups with a red frame. */
  function framed() {
    const fields = Array.from(
      document.querySelectorAll<HTMLInputElement>("input, select"),
    ).filter((field) => field.getAttribute("aria-invalid") === "true");
    for (const field of fields) expect(field.className).toContain("aria-invalid:border-destructive");
    const weekdays = document.querySelector('[data-slot="weekdays"]')!;
    return [...fields, ...(weekdays.classList.contains("outline-destructive") ? [weekdays] : [])];
  }
  const weekdays = () => button("Montag").parentElement;

  test("marks only the field with the error, without a dialog or a moved focus", () => {
    openStartPage([bakery]);
    type(count(), "51");
    expect(framed()).toEqual([]);
    act(() => count().focus());
    act(() => km().focus());

    expect(framed()).toEqual([count()]);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(km());

    type(count(), "50");
    expect(framed()).toEqual([]);
  });

  test("marks both times of a wrong tour", () => {
    openStartPage([careService]);

    typeAndLeave(times(1).end, "16:00");

    expect(framed()).toEqual([times(1).start, times(1).end]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("marks the group of weekdays", () => {
    openStartPage([{ ...bakery, workDays: [1] }]);
    expect(framed()).toEqual([]);

    choose("Montag");
    expect(framed()).toEqual([weekdays()]);
    expect(screen.queryByRole("dialog")).toBeNull();

    choose("Montag");
    expect(framed()).toEqual([]);
  });
});

describe("the warning before overwriting", () => {
  const dialog = () => screen.queryByRole("alertdialog");

  function editBakeryAndChoose(name: string) {
    openStartPage([bakery, butcher]);
    type(km(), "90");
    button(name).focus();
    choose(name);
  }

  test("overwrites after confirmation", async () => {
    editBakeryAndChoose("Metzgerei");
    expect(
      screen.getByRole("alertdialog", { name: "Ihre Eingaben überschreiben?" }),
    ).toBeDefined();
    expect(km().value).toBe("90");

    choose("Überschreiben");

    await waitFor(() => expect(dialog()).toBeNull());
    expect(isPressed("Metzgerei")).toBe(true);
    expect(shownValues()).toEqual(butcherValues);
  });

  test.each([
    ["button", () => choose("Eingaben behalten")],
    ["Escape key", () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })],
  ])("keeps everything after cancelling with the %s", async (_case, cancel) => {
    editBakeryAndChoose("Metzgerei");
    await waitFor(() => expect(document.activeElement).toBe(button("Eingaben behalten")));

    act(cancel);

    await waitFor(() => expect(dialog()).toBeNull());
    expect(isPressed("Bäckerei")).toBe(true);
    expect(isPressed("Metzgerei")).toBe(false);
    expect(shownValues()).toEqual({ ...bakeryValues, km: "90" });
  });

  test("does not appear after an undone change", () => {
    openStartPage([bakery, butcher]);
    type(km(), "90");
    type(km(), "120");

    choose("Metzgerei");

    expect(dialog()).toBeNull();
    expect(shownValues()).toEqual(butcherValues);
  });

  test("does not appear for the current industry, which changes nothing", () => {
    editBakeryAndChoose("Bäckerei");

    expect(dialog()).toBeNull();
    expect(km().value).toBe("90");
  });
});

test("switching the language keeps industry and inputs and translates the rest", () => {
  openStartPage(industries);
  choose("Bäckerei");
  type(consumption(), "22,5");
  typeAndLeave(count(), "51");
  expect(errors()).toEqual(["Bitte geben Sie 1 bis 50 Fahrzeuge ein."]);

  switchToEnglish();

  expect(isPressed("Bakery")).toBe(true);
  expect(input("Consumption in kWh/100 km").value).toBe("22,5");
  expect(input("Number").value).toBe("51");
  expect(input("Kilometers per day and vehicle").value).toBe("120");
  expect(input("Start").value).toBe("04:00");
  expect(isPressed("Saturday")).toBe(true);
  expect(isPressed("Sunday")).toBe(false);
  expect(
    screen.getByLabelText<HTMLSelectElement>("Vehicle class").selectedOptions[0].textContent,
  ).toBe("Compact van");
  expect(screen.getByText("adjusted")).toBeDefined();
  expect(button("Reset to class value")).toBeDefined();
  expect(errors()).toEqual(["Please enter 1 to 50 vehicles."]);
});

describe("without industries", () => {
  test.each([[null], [[]]])("the form is empty and usable (%j)", (value) => {
    openStartPage(value);

    expect(shownValues()).toEqual({
      tours: [["", ""]],
      km: "",
      workDays: [],
      count: "",
      vehicleClass: "Bitte wählen",
      consumption: "",
    });
    expect(errors()).toEqual([]);

    chooseClass("Kleinwagen");
    expect(consumption().value).toBe("16");
    expect(errors()).toEqual([]);
  });

  test("leaving empty fields shows their errors", () => {
    openStartPage(null);

    fireEvent.blur(times(0).start);
    fireEvent.blur(vehicleClass());

    expect(errors()).toEqual([
      "Bitte geben Sie eine Uhrzeit in 5-Minuten-Schritten ein.",
      "Bitte wählen Sie eine Fahrzeugklasse.",
    ]);
  });

  test("industries loaded later ask before they overwrite entered values", async () => {
    const { answer } = openStartPage(null);
    type(km(), "80");
    await clickToRefresh("Erneut versuchen");
    await answer(industries);

    choose("Bäckerei");
    expect(screen.getByRole("alertdialog")).toBeDefined();
    expect(km().value).toBe("80");

    choose("Überschreiben");
    expect(shownValues()).toEqual(bakeryValues);
  });
});
