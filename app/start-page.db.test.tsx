// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, inject, test, vi } from "vitest";

import { connectAdmin, deleteVisitors } from "../lib/backend/testing/visitors";
import { LanguageProvider } from "./language-provider";
import StartPage from "./page";
import { readLatestQuickCheck } from "./quick-check-actions";
import { switchBrowser } from "./testing/browser-cookies";

// Only what Next.js provides at runtime is replaced. Page, Server Actions and
// database are the real ones.
vi.mock("next/headers", async () => (await import("./testing/browser-cookies")).headers);
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("next/server", () => ({ connection: async () => {} }));

beforeEach(() => {
  const { url, publishableKey } = inject("localBackend");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", publishableKey);
});

afterEach(async () => {
  cleanup();
  const stored = await readLatestQuickCheck();
  switchBrowser("");
  vi.unstubAllEnvs();
  if (stored.ok && stored.quickCheck) await deleteVisitors(stored.quickCheck.ownerId);
});

async function openPage() {
  cleanup();
  render(<LanguageProvider initialLanguage="de">{await StartPage()}</LanguageProvider>);
}

const button = (name: string) => screen.getByRole("button", { name });
const input = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const result = () => within(screen.getByRole("region", { name: "Ergebnis" }));

test("the page offers the stored industries in their order", async () => {
  const { data } = await connectAdmin()
    .from("industries")
    .select("name_de")
    .order("id")
    .throwOnError();

  await openPage();

  const offered = within(screen.getByRole("group", { name: "Branche" })).getAllByRole("button");
  expect(offered.map(({ textContent }) => textContent)).toEqual(data.map((row) => row.name_de));
  expect(offered[0].getAttribute("aria-pressed")).toBe("true");
});

test("a change is calculated, stored and restored", async () => {
  await openPage();

  fireEvent.click(button("Bäckerei"));
  expect(input("Kilometer pro Tag und Fahrzeug").value).toBe("120");
  expect(input("Anzahl").value).toBe("3");
  expect(result().getByRole("status").textContent).toBe("GO");

  fireEvent.change(input("Anzahl"), { target: { value: "50" } });
  expect(result().getByRole("status").textContent).toBe("NO-GO");
  await waitFor(() => screen.getByText("Gespeichert"), { timeout: 5_000 });

  // The server calculates the result again and comes to the same decision.
  expect(await readLatestQuickCheck()).toMatchObject({
    ok: true,
    quickCheck: { vehicleCount: 50, decision: "NO_GO", reasons: ["GRID_LIMIT_EXCEEDED"] },
  });

  await openPage();
  await waitFor(() => expect(input("Anzahl").value).toBe("50"), { timeout: 5_000 });
  expect(button("Bäckerei").getAttribute("aria-pressed")).toBe("true");
  expect(result().getByRole("status").textContent).toBe("NO-GO");
});
