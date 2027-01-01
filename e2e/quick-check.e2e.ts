import { expect, test } from "@playwright/test";

import { isLoopbackUrl } from "../lib/backend/testing/loopback";

test("save a check, find it again after a reload and delete it", async ({ page, context }) => {
  const otherMachines: string[] = [];
  page.on("request", (request) => {
    if (/^(http|ws)/.test(request.url()) && !isLoopbackUrl(request.url())) {
      otherMachines.push(request.url());
    }
  });
  const industry = (name: string) => page.getByRole("button", { name, exact: true });
  const consumption = page.getByLabel("Verbrauch in kWh/100 km");
  const result = page.getByRole("region", { name: "Ergebnis" });
  const deleteButton = page.getByRole("button", { name: "Check löschen und neu beginnen" });

  await test.step("a new visitor sees the first industry and has no identity", async () => {
    await page.goto("/");
    await expect(industry("Pflegedienst")).toHaveAttribute("aria-pressed", "true");
    await expect(deleteButton).toBeHidden();
    expect(await context.cookies()).toEqual([]);
  });

  await test.step("a change is calculated and saved", async () => {
    await industry("Bäckerei").click();
    await consumption.fill("22,5");
    await expect(result.getByRole("status")).toHaveText("GO");
    await expect(result).toContainText("8,5\u00a0kW");
    await expect(page.getByText("Gespeichert", { exact: true })).toBeVisible();
  });

  await test.step("a reload restores the same check", async () => {
    await page.reload();
    await expect(industry("Bäckerei")).toHaveAttribute("aria-pressed", "true");
    await expect(consumption).toHaveValue("22,5");
    await expect(result).toContainText("8,5\u00a0kW");
  });

  await test.step("the deletion removes check and identity", async () => {
    await deleteButton.click();
    await page.getByRole("button", { name: "Löschen", exact: true }).click();
    await expect(page.getByText("Ihr Check ist gelöscht.")).toBeFocused();
    await expect(industry("Pflegedienst")).toHaveAttribute("aria-pressed", "true");
    expect(await context.cookies()).toEqual([]);
  });

  await test.step("a reload finds no check", async () => {
    await page.reload();
    await expect(industry("Pflegedienst")).toHaveAttribute("aria-pressed", "true");
    await expect(consumption).toHaveValue("16");
    await expect(deleteButton).toBeHidden();
  });

  expect(otherMachines).toEqual([]);
});
