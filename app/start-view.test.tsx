import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { StartView } from "./start-view";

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

  expect(screen.getByText("No industries saved yet.")).toBeDefined();
  expect(screen.queryByRole("list")).toBeNull();
});

test("lists the stored industries in the order they were added", () => {
  render(
    <StartView
      industries={[
        { id: 1, name: "Care service" },
        { id: 2, name: "Bakery" },
        { id: 3, name: "Craftsmen" },
      ]}
    />,
  );

  const items = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual([
    "Care service (ID 1)",
    "Bakery (ID 2)",
    "Craftsmen (ID 3)",
  ]);
  expect(screen.queryByText("No industries saved yet.")).toBeNull();
});

test("offers the form to add an industry", () => {
  render(<StartView industries={[]} />);

  expect(screen.getByRole("textbox", { name: "Industry name" })).toBeDefined();
  expect(screen.getByRole("button", { name: "Add industry" })).toBeDefined();
});
