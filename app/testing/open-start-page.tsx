import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Suspense, use, useState } from "react";
import { vi } from "vitest";

import type { Industry } from "../../lib/backend/industries";
import type { Language } from "../../lib/i18n/language";
import { LanguageProvider } from "../language-provider";
import { StartView } from "../start-view";
import { backend } from "./fake-backend";

type Industries = Industry[] | null;

// The IDs are not in order: the view must keep the order it receives.
export const careService: Industry = {
  id: 7,
  nameDe: "Pflegedienst",
  nameEn: "Care service",
  tours: [
    { start: "06:00", end: "10:00" },
    { start: "16:00", end: "20:00" },
  ],
  kmPerDay: 80,
  workDays: [1, 2, 3, 4, 5, 6, 7],
  vehicleCount: 5,
  vehicleClassId: "small-car",
};
export const bakery: Industry = {
  id: 3,
  nameDe: "Bäckerei",
  nameEn: "Bakery",
  tours: [{ start: "04:00", end: "12:00" }],
  kmPerDay: 120,
  workDays: [1, 2, 3, 4, 5, 6],
  vehicleCount: 3,
  vehicleClassId: "compact-van",
};
export const butcher: Industry = {
  id: 9,
  nameDe: "Metzgerei",
  nameEn: "Butcher",
  tours: [{ start: "06:00", end: "14:00" }],
  kmPerDay: 100,
  workDays: [1, 2, 3, 4, 5, 6],
  vehicleCount: 2,
  vehicleClassId: "refrigerated-van",
};
export const craftTrades: Industry = {
  id: 4,
  nameDe: "Handwerk",
  nameEn: "Craft trades",
  tours: [{ start: "07:00", end: "17:00" }],
  kmPerDay: 60,
  workDays: [1, 2, 3, 4, 5],
  vehicleCount: 6,
  vehicleClassId: "large-van",
};
export const industries = [careService, bakery, butcher, craftTrades];

/** Stands in for the router of Next.js. `openStartPage` connects it to the page. */
export const router = { refresh: vi.fn<() => void>() };

/**
 * Opens the page, by default in German as on a first visit. Like in the app, refreshing
 * keeps the page until the server has answered; `answer` sends that answer.
 * Use `reopenStartPage` for a visitor who may have a saved check.
 */
export function openStartPage(
  initial: Industries,
  { mayHaveCheck = false, language = "de" }: { mayHaveCheck?: boolean; language?: Language } = {},
) {
  let resolve: (industries: Industries) => void = () => {};

  function Page() {
    const [request, setRequest] = useState<Promise<Industries> | null>(null);
    router.refresh.mockImplementation(() => {
      setRequest(new Promise((settle) => (resolve = settle)));
    });
    return (
      <StartView
        industries={request ? use(request) : initial}
        mayHaveCheck={mayHaveCheck}
      />
    );
  }

  render(
    <LanguageProvider initialLanguage={language}>
      <Suspense>
        <Page />
      </Suspense>
    </LanguageProvider>,
  );
  return { answer: (next: Industries) => act(async () => resolve(next)) };
}

/** Opens the page again like a reload, and waits until a saved check is loaded. */
export async function reopenStartPage(initial: Industries, language: Language = "de") {
  cleanup();
  const page = openStartPage(initial, { mayHaveCheck: backend.hasVisitor, language });
  await act(async () => {});
  return page;
}

/** Clicks a button that refreshes the page, which then waits for `answer`. */
export function clickToRefresh(name: string) {
  return act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

export function switchToEnglish() {
  fireEvent.click(screen.getByRole("button", { name: /^EN/ }));
}
