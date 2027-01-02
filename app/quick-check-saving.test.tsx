import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi, type Mock } from "vitest";

import { quickCheckConstants } from "../lib/quick-check/constants";
import {
  actions,
  backend,
  givenSavedCheck,
  resetBackend,
  storedCheck,
  visitor,
} from "./testing/fake-backend";
import {
  bakery,
  careService,
  clickToRefresh,
  industries,
  openStartPage,
  reopenStartPage,
  router,
  switchToEnglish,
} from "./testing/open-start-page";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("./quick-check-actions", async () => (await import("./testing/fake-backend")).actions);
vi.mock("../lib/backend/visitor", async () => (await import("./testing/fake-backend")).visitor);

const LOADING = "Ihr gespeicherter Check wird geladen …";
const LOADING_FAILED =
  "Ihr gespeicherter Check konnte nicht geladen werden. Wenn Sie jetzt etwas ändern, beginnt ein neuer Check.";
const SAVING = "Wird gespeichert …";
const SAVED = "Gespeichert";
const INVALID = "Wird gespeichert, sobald alle Eingaben gültig sind.";
const FAILED = "Ihr Check konnte nicht gespeichert werden. Das Ergebnis gilt trotzdem.";
const SWITCHED_OFF = "Ihr Check wird zurzeit nicht gespeichert.";
const RETRY = "Erneut versuchen";
const DELETE = "Check löschen und neu beginnen";
const DELETED = "Ihr Check ist gelöscht.";
const DELETING_FAILED =
  "Ihr Check konnte nicht gelöscht werden. Bitte versuchen Sie es noch einmal.";

const button = (name: string) => screen.getByRole("button", { name });
const queryButton = (name: string) => screen.queryByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const isPressed = (name: string) => button(name).getAttribute("aria-pressed") === "true";
const input = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const km = () => input("Kilometer pro Tag und Fahrzeug");
const count = () => input("Anzahl");
const consumption = () => input("Verbrauch in kWh/100 km");
const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

const result = () => within(screen.getByRole("region", { name: /^(Ergebnis|Result)$/ }));
const decision = () => result().getByRole("status").textContent;
const totalPower = () =>
  result().getAllByRole("definition")[0].textContent.replaceAll("\u00a0", " ");

/** What the page says about saving. The result and the vehicles have a status of their own. */
function status() {
  const vehicles = screen.getByRole("region", { name: /^(Fahrzeuge|Vehicles)$/ });
  const card = screen.getByRole("region", { name: /^(Ergebnis|Result)$/ });
  const [own, ...others] = screen
    .getAllByRole("status")
    .filter((element) => !vehicles.contains(element) && !card.contains(element));
  expect(others).toEqual([]);
  return own.textContent;
}

/** Lets time pass and everything finish that is due then. */
const wait = (milliseconds: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });

const saves = () =>
  actions.createQuickCheck.mock.calls.length + actions.updateQuickCheck.mock.calls.length;

/** Makes the next call of an action wait until the returned function is called. */
function holdNext(name: keyof typeof actions) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  const mock = actions[name] as Mock<(...args: unknown[]) => Promise<unknown>>;
  const original = mock.getMockImplementation()!;
  mock.mockImplementationOnce(async (...args) => {
    await released;
    return original(...args);
  });
  return () =>
    act(async () => {
      release();
      await vi.advanceTimersByTimeAsync(0);
    });
}

beforeEach(() => {
  resetBackend();
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  router.refresh.mockReset();
  document.cookie = "nezra-language=; Path=/; Max-Age=0";
});

describe("saving automatically", () => {
  test("stores one check after the first change", async () => {
    openStartPage(industries);

    click("Bäckerei");
    await wait(999);
    expect(backend.checks).toEqual([]);
    await wait(1);

    const { id, nameDe, nameEn, ...values } = bakery;
    expect([nameDe, nameEn]).toEqual(["Bäckerei", "Bakery"]);
    expect(backend.checks).toHaveLength(1);
    expect(backend.checks[0]).toMatchObject({
      ...values,
      industryId: id,
      consumptionKwhPer100Km: 22,
    });
  });

  test("does nothing while the visitor only looks", async () => {
    openStartPage(industries);
    fireEvent.blur(km());
    await wait(60_000);

    expect(visitor.ensureVisitor).not.toHaveBeenCalled();
    expect(actions.readLatestQuickCheck).not.toHaveBeenCalled();
    expect(backend).toMatchObject({ checks: [], hasVisitor: false });
    expect(status()).toBe("");
  });

  test("does not count industries that arrive later as a change", async () => {
    const { answer } = openStartPage(null);
    await clickToRefresh(RETRY);
    await answer(industries);
    expect(km().value).toBe("80");

    await wait(60_000);

    expect(backend.checks).toEqual([]);
    expect(status()).toBe("");
  });

  test("saves only the last of several changes in a row", async () => {
    openStartPage(industries);

    for (const text of ["1", "12", "120"]) {
      await wait(900);
      type(km(), text);
    }
    await wait(1_000);

    expect(saves()).toBe(1);
    expect(backend.checks).toMatchObject([{ kmPerDay: 120 }]);
  });

  test("updates the same check after a further change", async () => {
    openStartPage(industries);
    type(count(), "3");
    await wait(1_000);
    const [{ id }] = backend.checks;

    type(count(), "4");
    await wait(1_000);

    expect(backend.checks).toMatchObject([{ id, vehicleCount: 4 }]);
  });

  test("waits for a running save and then stores the latest inputs", async () => {
    openStartPage(industries);
    const finish = holdNext("createQuickCheck");
    type(count(), "3");
    await wait(1_000);

    type(count(), "4");
    await wait(5_000);
    expect(saves()).toBe(1);
    await finish();
    await wait(0);

    expect(actions.createQuickCheck).toHaveBeenCalledOnce();
    expect(backend.checks).toMatchObject([{ vehicleCount: 4 }]);
    expect(status()).toBe(SAVED);
  });

  test("does not save a change that is undone within a second", async () => {
    openStartPage(industries);

    type(count(), "4");
    await wait(900);
    type(count(), "5");
    await wait(60_000);

    expect(saves()).toBe(0);
    expect(status()).toBe("");
  });

  test("does not save the same number written in another way", async () => {
    openStartPage(industries);
    type(consumption(), "22,5");
    await wait(1_000);

    type(consumption(), "22.50");
    await wait(60_000);

    expect(saves()).toBe(1);
    expect(status()).toBe(SAVED);
  });
});

describe("invalid inputs", () => {
  test("are not saved, and the page says when it saves again", async () => {
    openStartPage(industries);
    type(count(), "3");
    await wait(1_000);

    type(count(), "51");
    await wait(60_000);

    expect(backend.checks).toMatchObject([{ vehicleCount: 3 }]);
    expect(status()).toBe(INVALID);

    type(count(), "50");
    await wait(1_000);
    expect(backend.checks).toMatchObject([{ vehicleCount: 50 }]);
  });

  test("of an empty form lead to no message", async () => {
    openStartPage(null);
    await wait(60_000);

    expect(status()).toBe("");
    expect(backend.checks).toEqual([]);
  });
});

test("says that it saves and afterwards that the check is saved", async () => {
  openStartPage(industries);
  type(count(), "3");
  expect(status()).toBe(SAVING);

  const finish = holdNext("createQuickCheck");
  await wait(1_000);
  expect(status()).toBe(SAVING);
  await finish();

  expect(status()).toBe(SAVED);
});

describe("a failed save", () => {
  async function failToSave() {
    openStartPage(industries);
    backend.isReachable = false;
    type(count(), "3");
    await wait(1_000);
  }

  test("keeps inputs and result, which follow the change", async () => {
    await failToSave();

    expect(status()).toBe(FAILED);
    expect(count().value).toBe("3");
    expect(decision()).toBe("GO");
    expect(totalPower()).toBe("6,7 kW");
  });

  test("can be tried again", async () => {
    await failToSave();
    await wait(60_000);
    expect(backend.checks).toEqual([]);

    click(RETRY);
    expect(button(RETRY).getAttribute("aria-disabled")).toBe("true");
    await wait(0);
    expect(status()).toBe(FAILED);

    backend.isReachable = true;
    click(RETRY);
    await wait(0);

    expect(backend.checks).toMatchObject([{ vehicleCount: 3 }]);
    expect(status()).toBe(SAVED);
    expect(queryButton(RETRY)).toBeNull();
  });

  test("is followed by another attempt after the next change, also back to before", async () => {
    await failToSave();
    backend.isReachable = true;

    type(count(), "5");
    await wait(1_000);

    expect(backend.checks).toMatchObject([{ vehicleCount: 5 }]);
    expect(status()).toBe(SAVED);
  });

  test("is repeated when the visitor returns to the same inputs", async () => {
    await failToSave();
    backend.isReachable = true;

    type(count(), "");
    await wait(1_000);
    expect(status()).toBe(INVALID);
    type(count(), "3");
    await wait(1_000);

    expect(backend.checks).toMatchObject([{ vehicleCount: 3 }]);
    expect(status()).toBe(SAVED);
  });

  test.each([
    ["trying again", () => click(RETRY), 3],
    ["the next change", () => type(count(), "4"), 4],
  ])("whose answer was lost leads to one check after %s", async (_case, act, vehicleCount) => {
    openStartPage(industries);
    const store = actions.createQuickCheck.getMockImplementation()!;
    actions.createQuickCheck.mockImplementationOnce(async (...args) => {
      await store(...args);
      throw new Error("connection lost");
    });
    type(count(), "3");
    await wait(1_000);
    expect(status()).toBe(FAILED);
    const [{ id }] = backend.checks;

    act();
    await wait(1_000);

    expect(status()).toBe(SAVED);
    expect(backend.checks).toMatchObject([{ id, vehicleCount }]);
  });

  test.each(["createQuickCheck", "ensureVisitor"])("includes a rejected %s", async (name) => {
    openStartPage(industries);
    const mock = name === "ensureVisitor" ? visitor.ensureVisitor : actions.createQuickCheck;
    mock.mockRejectedValueOnce(new Error("fetch failed"));

    type(count(), "3");
    await wait(1_000);
    expect(status()).toBe(FAILED);

    click(RETRY);
    await wait(0);
    expect(status()).toBe(SAVED);
  });
});

test("a check deleted elsewhere is saved as a new one", async () => {
  const { id } = givenSavedCheck();
  await reopenStartPage(industries);
  Object.assign(backend, { checks: [], hasVisitor: false });

  type(count(), "4");
  await wait(1_000);

  expect(backend.checks).toMatchObject([{ vehicleCount: 4 }]);
  expect(backend.checks[0].id).not.toBe(id);
  expect(status()).toBe(SAVED);
});

test("an industry deleted meanwhile is removed from the check and the form", async () => {
  openStartPage(industries);
  backend.deletedIndustries = [careService.id];

  type(km(), "90");
  await wait(1_000);

  expect(backend.checks).toMatchObject([{ industryId: null, kmPerDay: 90, vehicleCount: 5 }]);
  expect(industries.map(({ nameDe }) => isPressed(nameDe))).toEqual([false, false, false, false]);
  expect([km().value, count().value, consumption().value]).toEqual(["90", "5", "16"]);
  expect(status()).toBe(SAVED);
  await wait(60_000);
  expect(saves()).toBe(2);
});

test("without new visitors, the page calculates and says that it does not save", async () => {
  openStartPage(industries);
  backend.acceptsVisitors = false;

  type(count(), "3");
  await wait(1_000);

  expect(status()).toBe(SWITCHED_OFF);
  expect(totalPower()).toBe("6,7 kW");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(queryButton(RETRY)).toBeNull();
  expect(queryButton(DELETE)).toBeNull();

  type(count(), "4");
  await wait(60_000);
  expect(totalPower()).toBe("7,6 kW");
  expect(visitor.ensureVisitor).toHaveBeenCalledOnce();
  expect(status()).toBe(SWITCHED_OFF);
});

describe("restoring the last check", () => {
  test("after a reload shows the same inputs and result", async () => {
    openStartPage(industries);
    click("Bäckerei");
    type(consumption(), "22,5");
    await wait(1_000);
    const before = [decision(), totalPower()];

    await reopenStartPage(industries);

    expect(isPressed("Bäckerei")).toBe(true);
    expect(isPressed("Pflegedienst")).toBe(false);
    expect([km().value, count().value, consumption().value]).toEqual(["120", "3", "22,5"]);
    expect([decision(), totalPower()]).toEqual(before);
    expect(status()).toBe(SAVED);
    await wait(60_000);
    expect(saves()).toBe(1);
  });

  test("shows decimals in the format of the language", async () => {
    givenSavedCheck({ consumptionKwhPer100Km: 22.5 });

    await reopenStartPage(industries, "en");

    expect(input("Consumption in kWh/100 km").value).toBe("22.5");
  });

  test("shows both tours", async () => {
    givenSavedCheck({ tours: careService.tours });

    await reopenStartPage(industries);

    const times = ["1. Tour", "2. Tour"].map((name) => {
      const group = within(screen.getByRole("group", { name }));
      return ["Beginn", "Ende"].map(
        (label) => group.getByLabelText<HTMLInputElement>(label).value,
      );
    });
    expect(times).toEqual([
      ["06:00", "10:00"],
      ["16:00", "20:00"],
    ]);
  });

  test("updates this check after a change", async () => {
    const { id } = givenSavedCheck();
    await reopenStartPage(industries);

    type(count(), "4");
    await wait(1_000);

    expect(backend.checks).toMatchObject([{ id, vehicleCount: 4 }]);
  });

  test("without an industry marks none and asks before overwriting", async () => {
    givenSavedCheck({ industryId: null, kmPerDay: 90 });
    await reopenStartPage(industries);

    expect(km().value).toBe("90");
    expect(industries.some(({ nameDe }) => isPressed(nameDe))).toBe(false);
    click("Bäckerei");

    expect(screen.getByRole("alertdialog", { name: "Ihre Eingaben überschreiben?" })).toBeDefined();
    expect(km().value).toBe("90");
  });

  test("keeps the industry of the check while the industries are not available", async () => {
    givenSavedCheck();
    await reopenStartPage(null);

    type(km(), "90");
    await wait(1_000);

    expect(backend.checks).toMatchObject([{ industryId: bakery.id, kmPerDay: 90 }]);
  });

  test("opens the form as for a new visitor when there is none", async () => {
    backend.hasVisitor = true;

    await reopenStartPage(industries);

    expect(isPressed("Pflegedienst")).toBe(true);
    expect(km().value).toBe("80");
    expect(status()).toBe("");
  });
});

describe("while a check is loading", () => {
  test("the page says so and shows neither a form nor a decision", async () => {
    givenSavedCheck();
    const finish = holdNext("readLatestQuickCheck");

    await reopenStartPage(industries);

    expect(screen.getByRole("status").textContent).toBe(LOADING);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("region")).toBeNull();
    expect(queryButton("Bäckerei")).toBeNull();

    await finish();
    expect(screen.queryByText(LOADING)).toBeNull();
    expect(isPressed("Bäckerei")).toBe(true);
  });

  test("a new visitor sees the form at once", () => {
    openStartPage(industries);

    expect(screen.queryByText(LOADING)).toBeNull();
    expect(km()).toBeDefined();
  });
});

describe("a check that could not be loaded", () => {
  async function failToLoad() {
    const check = givenSavedCheck();
    backend.isReachable = false;
    await reopenStartPage(industries);
    expect(screen.getByRole("alert").textContent).toContain(LOADING_FAILED);
    expect(isPressed("Pflegedienst")).toBe(true);
    return check;
  }

  test("can be loaded again", async () => {
    await failToLoad();
    backend.isReachable = true;

    click(RETRY);
    await wait(0);

    expect(isPressed("Bäckerei")).toBe(true);
    expect(screen.queryByText(LOADING_FAILED)).toBeNull();
  });

  test("is not touched by a change, which starts a new check", async () => {
    const earlier = await failToLoad();
    backend.isReachable = true;

    type(count(), "4");
    expect(screen.queryByText(LOADING_FAILED)).toBeNull();
    await wait(1_000);

    expect(backend.checks).toHaveLength(2);
    expect(backend.checks[0]).toBe(earlier);
    expect(backend.checks[1]).toMatchObject({ industryId: careService.id, vehicleCount: 4 });
  });

  test("includes a rejected promise", async () => {
    givenSavedCheck();
    actions.readLatestQuickCheck.mockRejectedValueOnce(new Error("fetch failed"));

    await reopenStartPage(industries);

    expect(screen.getByRole("alert").textContent).toContain(LOADING_FAILED);
  });
});

describe("the result of a restored check", () => {
  const today = { ...quickCheckConstants };
  const BASE_LOAD = "Grundlast des Gebäudes";

  afterEach(() => {
    Object.assign(quickCheckConstants, today);
  });

  /** All assumptions with values and sources, without opening the page again. */
  function explanation() {
    click("Annahmen und Rechenweg");
    const dialog = within(screen.getByRole("dialog"));
    const texts = dialog
      .getAllByRole("term")
      .map((term) => term.parentElement!.textContent.replaceAll("\u00a0", " "));
    fireEvent.click(dialog.getByRole("button", { name: "Schließen" }));
    return texts;
  }

  async function openWithChangedBaseLoad() {
    givenSavedCheck();
    Object.assign(quickCheckConstants, {
      version: "3.0.0",
      baseLoadKw: { ...today.baseLoadKw, value: 10 },
    });
    await reopenStartPage(industries);
  }

  test("uses the constants of then, and names them as saved values", async () => {
    await openWithChangedBaseLoad();

    expect([decision(), totalPower()]).toEqual(["GO", "8,4 kW"]);
    expect(explanation()).toContain(`${BASE_LOAD}4 kWGespeicherter Wert dieses Checks`);
    await wait(60_000);
    expect(saves()).toBe(0);
  });

  test("uses the constants of today after a change", async () => {
    await openWithChangedBaseLoad();

    type(count(), "4");

    expect(totalPower()).toBe("15,9 kW");
    expect(explanation()).toContain(`${BASE_LOAD}10 kWFester Wert`);
  });

  test("has the same explanation as before while the constants are unchanged", async () => {
    openStartPage(industries);
    click("Bäckerei");
    const before = explanation();
    await wait(1_000);

    await reopenStartPage(industries);

    expect(explanation()).toEqual(before);
  });
});

test("a new rendering of the page keeps form and inputs", async () => {
  const { answer } = openStartPage(null);
  type(km(), "90");
  await wait(1_000);

  // The page now gets new industries, as after a Server Action that sets a cookie.
  await clickToRefresh(RETRY);
  await answer(industries);

  expect(km().value).toBe("90");
  expect(screen.queryByText(LOADING)).toBeNull();
  expect(actions.readLatestQuickCheck).not.toHaveBeenCalled();
});

describe("deleting the check", () => {
  const confirm = () =>
    act(async () => {
      click("Löschen");
      await vi.advanceTimersByTimeAsync(0);
    });

  async function openSaved() {
    givenSavedCheck();
    await reopenStartPage(industries);
  }

  test("starts again as for a new visitor", async () => {
    await openSaved();

    click(DELETE);
    const dialog = within(screen.getByRole("alertdialog", { name: "Ihren Check löschen?" }));
    expect(
      dialog.getByText(
        "Ihre Eingaben, das Ergebnis und die ID in Ihrem Browser werden endgültig gelöscht.",
      ),
    ).toBeDefined();
    expect(backend.checks).toHaveLength(1);
    await confirm();

    expect(backend).toMatchObject({ checks: [], hasVisitor: false });
    expect(isPressed("Pflegedienst")).toBe(true);
    expect(km().value).toBe("80");
    expect(queryButton(DELETE)).toBeNull();
    await wait(60_000);
    expect(document.activeElement).toBe(screen.getByText(DELETED));
    expect(saves()).toBe(0);

    await reopenStartPage(industries);
    expect(isPressed("Pflegedienst")).toBe(true);
    expect(screen.queryByText(DELETED)).toBeNull();
  });

  test("saves a new check after the next change", async () => {
    await openSaved();
    click(DELETE);
    await confirm();

    type(count(), "4");
    expect(screen.queryByText(DELETED)).toBeNull();
    await wait(1_000);

    expect(backend.checks).toMatchObject([{ industryId: careService.id, vehicleCount: 4 }]);
    expect(button(DELETE)).toBeDefined();
  });

  test.each([
    ["button", () => click("Behalten")],
    ["Escape key", () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })],
  ])("can be cancelled with the %s", async (_case, cancel) => {
    await openSaved();
    const before = [...backend.checks];

    click(DELETE);
    await wait(100);
    act(cancel);
    await wait(1_000);

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(actions.deleteAllQuickChecks).not.toHaveBeenCalled();
    expect(backend.checks).toEqual(before);
    expect(km().value).toBe("120");
  });

  test("right after a change cancels the planned save", async () => {
    await openSaved();

    type(count(), "4");
    click(DELETE);
    await confirm();
    await wait(60_000);

    expect(saves()).toBe(0);
    expect(backend.checks).toEqual([]);
  });

  test("waits for a running save", async () => {
    await openSaved();
    const finish = holdNext("updateQuickCheck");
    type(count(), "4");
    await wait(1_000);

    click(DELETE);
    await confirm();
    expect(actions.deleteAllQuickChecks).not.toHaveBeenCalled();
    expect(button(DELETE).getAttribute("aria-disabled")).toBe("true");
    await finish();
    await wait(60_000);

    expect(backend).toMatchObject({ checks: [], hasVisitor: false });
    expect(screen.getByText(DELETED)).toBeDefined();
  });

  test.each(["an error", "a rejected promise"])("says so after %s and can be repeated", async (c) => {
    await openSaved();
    if (c === "an error") backend.isReachable = false;
    else actions.deleteAllQuickChecks.mockRejectedValueOnce(new Error("fetch failed"));

    click(DELETE);
    await confirm();

    expect(screen.getByRole("alert").textContent).toBe(DELETING_FAILED);
    expect(km().value).toBe("120");
    expect(visitor.forgetVisitor).not.toHaveBeenCalled();
    expect(backend.checks).toHaveLength(1);

    backend.isReachable = true;
    click(DELETE);
    await confirm();
    expect(backend.checks).toEqual([]);
    expect(screen.getByText(DELETED)).toBeDefined();
  });

  test("stores nothing again when only the identity could not be removed", async () => {
    await openSaved();
    visitor.forgetVisitor.mockResolvedValueOnce({ ok: false, error: "unavailable" });
    type(count(), "4");

    click(DELETE);
    await confirm();
    await wait(60_000);

    expect(screen.getByRole("alert").textContent).toBe(DELETING_FAILED);
    expect(backend.checks).toEqual([]);
    expect(status()).toBe("");

    click(DELETE);
    await confirm();
    expect(backend.hasVisitor).toBe(false);
    expect(screen.getByText(DELETED)).toBeDefined();
  });

  test("is possible after a first save whose answer was lost", async () => {
    openStartPage(industries);
    const store = actions.createQuickCheck.getMockImplementation()!;
    actions.createQuickCheck.mockImplementationOnce(async (...args) => {
      await store(...args);
      throw new Error("connection lost");
    });
    type(count(), "3");
    await wait(1_000);
    expect(status()).toBe(FAILED);
    expect(backend.checks).toHaveLength(1);

    click(DELETE);
    await confirm();

    expect(backend).toMatchObject({ checks: [], hasVisitor: false });
    expect(screen.getByText(DELETED)).toBeDefined();
  });

  test("stores no change made meanwhile when only the identity could not be removed", async () => {
    await openSaved();
    visitor.forgetVisitor.mockResolvedValueOnce({ ok: false, error: "unavailable" });
    const finish = holdNext("deleteAllQuickChecks");
    click(DELETE);
    await confirm();

    type(count(), "4");
    await finish();
    await wait(60_000);
    expect(screen.getByRole("alert").textContent).toBe(DELETING_FAILED);
    expect(backend.checks).toEqual([]);

    type(count(), "5");
    await wait(1_000);
    expect(backend.checks).toMatchObject([{ vehicleCount: 5 }]);
  });

  test("is not offered when saving failed before there was an identity", async () => {
    openStartPage(industries);
    backend.isReachable = false;
    type(count(), "3");
    await wait(1_000);

    expect(status()).toBe(FAILED);
    expect(queryButton(DELETE)).toBeNull();
  });

  test("is not offered while nothing is saved", () => {
    openStartPage(industries);

    expect(queryButton(DELETE)).toBeNull();
  });
});

describe("the privacy notice", () => {
  const STATEMENTS = {
    de: [
      "speichert Ihre Änderungen automatisch, damit Sie Ihren Check später wiederfinden",
      "Ihre Eingaben, die Branche und das Ergebnis, ohne Namen und E-Mail-Adresse",
      "beim ersten Speichern eine zufällige ID in Ihrem Browser",
      "speichert der Server auch Ihre IP-Adresse und die Kennung Ihres Browsers",
      "wird 12 Monate nach der letzten Änderung gelöscht",
      "höchstens 400 Tage nach Ihrem letzten Besuch",
      "Mit „Check löschen und neu beginnen“ löschen Sie beides sofort",
      "eine ID ohne Check höchstens 31 Tage",
    ],
    en: [
      "saves your changes automatically so that you can find your check again later",
      "your inputs, the industry and the result, without your name or email address",
      "a random ID into your browser when it saves for the first time",
      "the server also stores your IP address and the identification of your browser",
      "deleted 12 months after the last change",
      "at most 400 days after your last visit",
      "With “Delete check and start again” you delete both immediately",
      "keeps an ID without a check for at most 31 days",
    ],
  };

  test.each(["de", "en"] as const)("says everything before the first save (%s)", (language) => {
    openStartPage(industries, { language });

    const notice = screen.getByText(/^Nezra (speichert|saves)/).textContent;
    for (const statement of STATEMENTS[language]) expect(notice).toContain(statement);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(backend.hasVisitor).toBe(false);
  });

  test("is also there while a check is loading", async () => {
    givenSavedCheck();
    const finish = holdNext("readLatestQuickCheck");
    await reopenStartPage(industries);

    expect(screen.getByText(/^Nezra speichert/)).toBeDefined();
    await finish();
  });
});

test("switching the language translates all texts and saves, loads and deletes nothing", async () => {
  givenSavedCheck();
  await reopenStartPage(industries);
  expect(status()).toBe(SAVED);
  const before = [...backend.checks];

  switchToEnglish();
  await wait(60_000);

  expect(status()).toBe("Saved");
  expect(button("Delete check and start again")).toBeDefined();
  expect(screen.getByText(/^Nezra saves your changes automatically/)).toBeDefined();
  expect(backend.checks).toEqual(before);
  expect(saves()).toBe(0);
  expect(actions.readLatestQuickCheck).toHaveBeenCalledOnce();
  expect(actions.deleteAllQuickChecks).not.toHaveBeenCalled();
});

test("another check of the same visitor is not restored", async () => {
  givenSavedCheck({ vehicleCount: 1 });
  backend.checks.push(storedCheck({ vehicleCount: 2 }));

  await reopenStartPage(industries);

  expect(count().value).toBe("2");
});
