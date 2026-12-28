import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import StartPage from "./page";

afterEach(cleanup);

test("start page names Nezra and explains its purpose to small fleet owners", () => {
  render(<StartPage />);

  expect(
    screen.getByRole("heading", { level: 1, name: "Nezra" }),
  ).toBeDefined();
  expect(
    screen.getByText(/owners of small vehicle fleets plan electric vehicle charging/),
  ).toBeDefined();
});

test("start page shows the Nezra wordmark as its heading, followed by the subheading", () => {
  render(<StartPage />);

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
