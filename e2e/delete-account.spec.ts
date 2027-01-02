import { expect } from "@playwright/test";
import {
  button,
  expectProblem,
  field,
  heading,
  link,
  open,
} from "./support/forms.ts";
import { test } from "./support/visitor.ts";

test("someone can delete their account from settings by typing their password", async ({
  page,
  signUp,
}) => {
  const { email, password } = await signUp();
  await open(page, "/settings");
  await link(page, "Delete your account").click();
  await expect(heading(page)).toHaveText("Delete your account");

  await button(page, "Delete account").click();
  await expectProblem(field(page, "Password"), "Enter your password.");
  await field(page, "Password").fill(`${password}-wrong`);
  await button(page, "Delete account").click();
  await expectProblem(field(page, "Password"), "That password isn't right.");

  await field(page, "Password").fill(password);
  await button(page, "Delete account").click();
  await expect(heading(page)).toHaveText("Sign in");
  await expect(page.getByRole("status")).toHaveText("Your account is deleted.");

  await field(page, "Email").fill(email);
  await field(page, "Password").fill(password);
  await button(page, "Sign in").click();
  await expect(page.getByRole("alert")).toHaveText(
    "That email and password don't match an account.",
  );
  await page.goto("/today");
  await expect(page).toHaveURL("/sign-in");
});
