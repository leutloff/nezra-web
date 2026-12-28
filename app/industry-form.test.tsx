import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { IndustryForm, type IndustryFormAction } from "./industry-form";

afterEach(cleanup);

function submit(name: string) {
  const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Industry name" });
  fireEvent.change(field, { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: "Add industry" }));
  return field;
}

test("the field is empty after a successful add", async () => {
  const action = vi.fn<IndustryFormAction>(async (_state, formData) => ({
    status: "saved",
    industry: { id: 1, name: String(formData.get("name")).trim() },
  }));
  render(<IndustryForm action={action} />);

  const field = submit("  Care service  ");

  await waitFor(() => expect(action).toHaveBeenCalledTimes(1));
  expect(action.mock.calls[0][1].get("name")).toBe("  Care service  ");
  await waitFor(() => expect(field.value).toBe(""));
  expect(screen.queryByRole("alert")).toBeNull();
});

test("a rejected add shows the message and keeps the input", async () => {
  const action = vi.fn<IndustryFormAction>(async (_state, formData) => ({
    status: "error",
    error: "This industry already exists.",
    name: String(formData.get("name")),
  }));
  render(<IndustryForm action={action} />);

  submit("bakery");

  expect((await screen.findByRole("alert")).textContent).toBe("This industry already exists.");
  expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Industry name" }).value).toBe(
    "bakery",
  );
});
