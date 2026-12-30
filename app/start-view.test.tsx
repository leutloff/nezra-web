import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import type { Industry } from "../lib/backend/industries";
import { LanguageProvider } from "./language-provider";
import { StartView } from "./start-view";

const TEXTS = {
  de: {
    title: "Ist Ihre Flotte am nächsten Tag startklar?",
    heading: "Branchen",
    empty: "Noch keine Branchen vorhanden.",
    notAvailable:
      "Die Branchen konnten nicht geladen werden. Bitte versuchen Sie es später noch einmal.",
    names: ["Pflegedienst", "Bäckerei", "Metzgerei", "Handwerk"],
  },
  en: {
    title: "Is your fleet ready to roll tomorrow?",
    heading: "Industries",
    empty: "No industries available yet.",
    notAvailable: "The industries could not be loaded. Please try again later.",
    names: ["Care service", "Bakery", "Butcher", "Craft trades"],
  },
};

const languages = ["de", "en"] as const;

// The IDs are not in order: the view must keep the order it receives.
const industries: Industry[] = [
  { id: 7, nameDe: "Pflegedienst", nameEn: "Care service" },
  { id: 3, nameDe: "Bäckerei", nameEn: "Bakery" },
  { id: 9, nameDe: "Metzgerei", nameEn: "Butcher" },
  { id: 4, nameDe: "Handwerk", nameEn: "Craft trades" },
];

/** Opens the page in German, as on a first visit, then switches if needed. */
function open(value: Industry[] | null, language: "de" | "en" = "de") {
  render(
    <LanguageProvider initialLanguage="de">
      <StartView industries={value} />
    </LanguageProvider>,
  );
  if (language === "en") {
    fireEvent.click(screen.getByRole("button", { name: /^EN/ }));
  }
}

afterEach(() => {
  cleanup();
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

test.each(languages)("lists the names in the given order, without IDs (%s)", (language) => {
  open(industries, language);

  const { heading, names, empty, notAvailable } = TEXTS[language];
  expect(screen.getByRole("heading", { level: 2, name: heading })).toBeDefined();
  const items = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual(names);
  expect(screen.queryByText(empty)).toBeNull();
  expect(screen.queryByText(notAvailable)).toBeNull();
});

test.each(languages)("says so when no industry is stored (%s)", (language) => {
  open([], language);

  expect(screen.getByText(TEXTS[language].empty)).toBeDefined();
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.queryByText(TEXTS[language].notAvailable)).toBeNull();
});

test.each(languages)("says so when the industries could not be loaded (%s)", (language) => {
  open(null, language);

  expect(screen.getByText(TEXTS[language].notAvailable)).toBeDefined();
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.queryByText(TEXTS[language].empty)).toBeNull();
  expect(
    screen.getByRole("heading", { level: 1, name: TEXTS[language].title }),
  ).toBeDefined();
});

test.each([[industries], [[]], [null]])("offers no form to add an industry", (value) => {
  open(value);

  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("form")).toBeNull();
  // Only the language switch has buttons.
  expect(screen.getAllByRole("button")).toHaveLength(2);
});
