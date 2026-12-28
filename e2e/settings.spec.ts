import { expect, type Page } from "@playwright/test";
import { button, open } from "./support/forms.ts";
import { test } from "./support/visitor.ts";

function select(page: Page, label: RegExp) {
  return page.getByRole("combobox", { name: label });
}

test("settings start from sign-up, and changes are kept", async ({
  page,
  signUp,
}) => {
  await signUp({ timeZone: "Europe/London" });
  await open(page, "/settings");
  const targetRecall = select(page, /Target recall/);
  const timeZone = select(page, /Time zone/);
  await expect(targetRecall).toHaveValue("0.9");
  await expect(timeZone).toHaveValue("Europe/London");

  const recalls = targetRecall.getByRole("option");
  await expect(recalls.first()).toHaveText("85%");
  await expect(recalls.last()).toHaveText("97%");
  await targetRecall.selectOption("97%");
  await timeZone.selectOption("New York (America)");
  await button(page, "Save settings").click();
  await expect(page.getByRole("status")).toHaveText("Settings saved.");

  await open(page, "/today");
  await open(page, "/settings");
  await expect(targetRecall).toHaveValue("0.97");
  await expect(timeZone).toHaveValue("America/New_York");
});

test("signing out closes the private pages", async ({ page, signUp }) => {
  await signUp();
  await open(page, "/settings");
  await button(page, "Sign out").click();
  await expect(page).toHaveURL("/sign-in");
  await page.goto("/today");
  await expect(page).toHaveURL("/sign-in");
});
