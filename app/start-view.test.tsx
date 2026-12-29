import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { StartView } from "./start-view";

const LOAD_ERROR = "The industries could not be loaded. Please try again later.";

const industries = [
  { id: 7, nameDe: "Pflegedienst", nameEn: "Care service" },
  { id: 3, nameDe: "Bäckerei", nameEn: "Bakery" },
  { id: 9, nameDe: "Handwerk", nameEn: "Craft trades" },
];

afterEach(cleanup);

test("start page names Nezra and explains its purpose to small fleet owners", () => {
  render(<StartView industries={[]} />);

  expect(
    screen.getByRole("heading", { level: 1, name: "Nezra" }),
  ).toBeDefined();
  expect(
    screen.getByText(/owners of small vehicle fleets plan electric vehicle charging/),
  ).toBeDefined();
});

test("start page shows the Nezra wordmark as its heading, followed by the subheading", () => {
  render(<StartView industries={[]} />);

  const heading = screen.getByRole("heading", { level: 1, name: "Nezra" });
  const wordmark = within(heading).getByRole("img", { name: "Nezra" });
  expect(wordmark.getAttribute("src")).toMatch(/nezra-logo-wordmark\.svg$/);

  const subheading = screen.getByRole("heading", {
    level: 2,
    name: "Plan charging for your small fleet",
  });
  expect(
    heading.compareDocumentPosition(subheading) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

test("says so when no industry is stored", () => {
  render(<StartView industries={[]} />);

  expect(screen.getByText("No industries available yet.")).toBeDefined();
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.queryByText(LOAD_ERROR)).toBeNull();
});

test("lists the English names in the given order, without IDs", () => {
  render(<StartView industries={industries} />);

  const items = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual([
    "Care service",
    "Bakery",
    "Craft trades",
  ]);
  expect(screen.queryByText("No industries available yet.")).toBeNull();
  expect(screen.queryByText(LOAD_ERROR)).toBeNull();
});

test("says so when the industries could not be loaded, and still explains Nezra", () => {
  render(<StartView industries={null} />);

  expect(screen.getByText(LOAD_ERROR)).toBeDefined();
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.queryByText("No industries available yet.")).toBeNull();
  expect(screen.getByRole("heading", { level: 1, name: "Nezra" })).toBeDefined();
  expect(
    screen.getByText(/owners of small vehicle fleets plan electric vehicle charging/),
  ).toBeDefined();
});

test.each([[industries], [[]], [null]])("offers no form to add an industry", (value) => {
  render(<StartView industries={value} />);

  expect(screen.queryByRole("textbox", { name: "Industry name" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Add industry" })).toBeNull();
});
