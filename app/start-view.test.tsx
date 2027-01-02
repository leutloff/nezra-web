import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { Industry } from "../lib/backend/industries";
import {
  clickToRefresh,
  industries,
  openStartPage,
  router,
  switchToEnglish,
} from "./testing/open-start-page";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("./quick-check-actions", async () => (await import("./testing/fake-backend")).actions);
vi.mock("../lib/backend/visitor", async () => (await import("./testing/fake-backend")).visitor);

const TEXTS = {
  de: {
    title: "Ist Ihre Flotte am nächsten Tag startklar?",
    heading: "Branche",
    empty: "Noch keine Branchen vorhanden.",
    notAvailable:
      "Die Branchen konnten nicht geladen werden. Bitte versuchen Sie es später noch einmal.",
    retry: "Erneut versuchen",
    retrying: "Wird geladen …",
    km: "Kilometer pro Tag und Fahrzeug",
    names: ["Pflegedienst", "Bäckerei", "Metzgerei", "Handwerk"],
  },
  en: {
    title: "Is your fleet ready to roll tomorrow?",
    heading: "Industry",
    empty: "No industries available yet.",
    notAvailable: "The industries could not be loaded. Please try again later.",
    retry: "Try again",
    retrying: "Loading …",
    km: "Kilometers per day and vehicle",
    names: ["Care service", "Bakery", "Butcher", "Craft trades"],
  },
};

const languages = ["de", "en"] as const;

function open(value: Industry[] | null, language: "de" | "en" = "de") {
  const page = openStartPage(value);
  if (language === "en") switchToEnglish();
  return page;
}

const button = (name: string) => screen.getByRole("button", { name });
const kmPerDay = (language: "de" | "en") =>
  screen.getByLabelText<HTMLInputElement>(TEXTS[language].km);

function offeredIndustries(language: "de" | "en") {
  const group = screen.getByRole("group", { name: TEXTS[language].heading });
  return within(group).getAllByRole("button");
}

const chosenNames = (language: "de" | "en") =>
  offeredIndustries(language)
    .filter((option) => option.getAttribute("aria-pressed") === "true")
    .map((option) => option.textContent);

afterEach(() => {
  cleanup();
  router.refresh.mockReset();
  document.cookie = "nezra-language=; Path=/; Max-Age=0";
});

test.each(languages)("the header shows wordmark, title and switch (%s)", (language) => {
  open([], language);

  const header = within(screen.getByRole("banner"));
  expect(
    header.getByRole("img", { name: "Nezra" }).getAttribute("src"),
  ).toMatch(/nezra-logo-wordmark\.svg$/);
  expect(
    screen
      .getAllByRole("heading", { level: 1 })
      .map((heading) => heading.textContent),
  ).toEqual([TEXTS[language].title]);
  expect(header.getByRole("heading", { level: 1 })).toBeDefined();
  expect(header.getByRole("button", { name: /^DE/ })).toBeDefined();
  expect(header.getByRole("button", { name: /^EN/ })).toBeDefined();
});

test.each(languages)("offers the industries in the given order, without IDs (%s)", (language) => {
  open(industries, language);

  const { heading, names, empty, notAvailable, retry } = TEXTS[language];
  expect(screen.getByRole("heading", { level: 2, name: heading })).toBeDefined();
  expect(offeredIndustries(language).map((option) => option.textContent)).toEqual(names);
  expect(screen.queryByText(empty)).toBeNull();
  expect(screen.queryByText(notAvailable)).toBeNull();
  expect(screen.queryByRole("button", { name: retry })).toBeNull();
});

test.each(languages)("says so when no industry is stored, without a retry (%s)", (language) => {
  open([], language);

  const { heading, empty, notAvailable, retry } = TEXTS[language];
  expect(screen.getByText(empty)).toBeDefined();
  expect(screen.queryByRole("group", { name: heading })).toBeNull();
  expect(screen.queryByText(notAvailable)).toBeNull();
  expect(screen.queryByRole("button", { name: retry })).toBeNull();
  expect(kmPerDay(language).value).toBe("");
});

test.each(languages)("says so when the industries could not be loaded (%s)", (language) => {
  open(null, language);

  const { title, heading, empty, notAvailable, retry } = TEXTS[language];
  expect(screen.getByText(notAvailable)).toBeDefined();
  expect(button(retry)).toBeDefined();
  expect(screen.queryByRole("group", { name: heading })).toBeNull();
  expect(screen.queryByText(empty)).toBeNull();
  expect(screen.getByRole("heading", { level: 1, name: title })).toBeDefined();
});

test.each([[industries], [[]], [null]])("offers no form to add an industry", (value) => {
  open(value);

  expect(screen.queryByRole("form")).toBeNull();
  expect(screen.queryByLabelText(/Name/)).toBeNull();
});

describe.each(languages)("trying to load the industries again (%s)", (language) => {
  const { names, notAvailable, retry, retrying } = TEXTS[language];

  test("shows that it is loading and cannot be started twice", async () => {
    const { answer } = open(null, language);

    await clickToRefresh(retry);
    fireEvent.click(button(retrying));

    expect(button(retrying).getAttribute("aria-disabled")).toBe("true");
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(kmPerDay(language)).toBeDefined();

    await answer(industries);
    expect(screen.queryByRole("button", { name: retrying })).toBeNull();
  });

  test("chooses the first industry in an untouched form", async () => {
    const { answer } = open(null, language);

    await clickToRefresh(retry);
    await answer(industries);

    expect(offeredIndustries(language).map((option) => option.textContent)).toEqual(names);
    expect(chosenNames(language)).toEqual([names[0]]);
    expect(kmPerDay(language).value).toBe("80");
    expect(screen.queryByText(notAvailable)).toBeNull();
  });

  test("keeps values entered meanwhile and chooses no industry", async () => {
    const { answer } = open(null, language);
    fireEvent.change(kmPerDay(language), { target: { value: "90" } });

    await clickToRefresh(retry);
    await answer(industries);

    expect(offeredIndustries(language)).toHaveLength(4);
    expect(chosenNames(language)).toEqual([]);
    expect(kmPerDay(language).value).toBe("90");
  });

  test("keeps values entered while loading", async () => {
    const { answer } = open(null, language);

    await clickToRefresh(retry);
    await act(async () => {
      fireEvent.change(kmPerDay(language), { target: { value: "90" } });
    });
    await answer(industries);

    expect(chosenNames(language)).toEqual([]);
    expect(kmPerDay(language).value).toBe("90");
  });

  test("shows message and button again without success", async () => {
    const { answer } = open(null, language);
    fireEvent.change(kmPerDay(language), { target: { value: "90" } });

    await clickToRefresh(retry);
    await answer(null);

    expect(screen.getByText(notAvailable)).toBeDefined();
    expect(button(retry).getAttribute("aria-disabled")).not.toBe("true");
    expect(kmPerDay(language).value).toBe("90");
  });
});
