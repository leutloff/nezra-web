import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { LanguageProvider, useLanguage } from "./language-provider";
import { LanguageSwitch } from "./language-switch";

function Title() {
  return <p>{useLanguage().t.header.title}</p>;
}

const GERMAN = "Ist Ihre Flotte am nächsten Tag startklar?";
const ENGLISH = "Is your fleet ready to roll tomorrow?";

const german = () => screen.getByRole("button", { name: "DE Deutsch" });
const english = () => screen.getByRole("button", { name: "EN English" });

beforeEach(() => {
  // The layout sets this on the server.
  document.documentElement.lang = "de";
  render(
    <LanguageProvider initialLanguage="de">
      <LanguageSwitch />
      <Title />
      <input aria-label="input" />
    </LanguageProvider>,
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.cookie = "nezra-language=; Path=/; Max-Age=0";
});

test("starts in German and stores no language", () => {
  expect(screen.getByText(GERMAN)).toBeDefined();
  expect(german().getAttribute("aria-pressed")).toBe("true");
  expect(english().getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("group", { name: "Sprache" })).toBeDefined();
  expect(document.cookie).toBe("");
});

test("switches to English and keeps typed input", () => {
  const input = screen.getByRole<HTMLInputElement>("textbox");
  fireEvent.change(input, { target: { value: "typed" } });

  fireEvent.click(english());

  expect(screen.getByText(ENGLISH)).toBeDefined();
  expect(screen.queryByText(GERMAN)).toBeNull();
  expect(document.documentElement.lang).toBe("en");
  expect(german().getAttribute("aria-pressed")).toBe("false");
  expect(english().getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("group", { name: "Language" })).toBeDefined();
  expect(document.cookie).toBe("nezra-language=en");
  expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("typed");
});

test("switches back to German", () => {
  fireEvent.click(english());
  fireEvent.click(german());

  expect(screen.getByText(GERMAN)).toBeDefined();
  expect(document.documentElement.lang).toBe("de");
  expect(german().getAttribute("aria-pressed")).toBe("true");
  expect(english().getAttribute("aria-pressed")).toBe("false");
  expect(document.cookie).toBe("nezra-language=de");
});

test("stores the language for one year and the whole site", () => {
  const setCookie = vi.spyOn(document, "cookie", "set");

  fireEvent.click(english());

  expect(setCookie).toHaveBeenCalledExactlyOnceWith(
    "nezra-language=en; Path=/; Max-Age=31536000; SameSite=Lax",
  );
});

test("marks each language name with its language", () => {
  expect(screen.getByText("Deutsch").lang).toBe("de");
  expect(screen.getByText("English").lang).toBe("en");
});
