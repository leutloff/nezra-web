import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import StartPage from "./page";

test("start page names Nezra and explains its purpose to small fleet owners", () => {
  render(<StartPage />);

  expect(
    screen.getByRole("heading", { level: 1, name: "Nezra" }),
  ).toBeDefined();
  expect(
    screen.getByText(/owners of small vehicle fleets plan electric vehicle charging/),
  ).toBeDefined();
});
