import { expect, type Page } from "@playwright/test";
import { button, open } from "./support/forms.ts";
import { test } from "./support/visitor.ts";

function select(page: Page, label: RegExp) {
  return page.getByRole("button", { name: label });
}

function option(page: Page, name: string) {
  return page.getByRole("option", { name, exact: true });
}

test("settings start from sign-up, and changes are kept", async ({
  page,
  signUp,
}) => {
  await signUp({ timeZone: "Europe/London" });
  await open(page, "/settings");
  const targetRecall = select(page, /Target recall/);
  const timeZone = select(page, /Time zone/);
  await expect(targetRecall).toContainText("90%");
  await expect(timeZone).toContainText("London (Europe)");

  await targetRecall.click();
  await expect(page.getByRole("option").first()).toHaveText("85%");
  await expect(page.getByRole("option").last()).toHaveText("97%");
  await option(page, "97%").click();
  await timeZone.click();
  await option(page, "New York (America)").click();
  await button(page, "Save settings").click();
  await expect(page.getByRole("status")).toHaveText("Settings saved.");

  await open(page, "/today");
  await open(page, "/settings");
  await expect(targetRecall).toContainText("97%");
  await expect(timeZone).toContainText("New York (America)");
});

test("signing out closes the private pages", async ({ page, signUp }) => {
  await signUp();
  await open(page, "/settings");
  await button(page, "Sign out").click();
  await expect(page).toHaveURL("/sign-in");
  await page.goto("/today");
  await expect(page).toHaveURL("/sign-in");
});
