import { expect } from "@playwright/test";
import { codesSentTo } from "../app/.server/testing/mailbox.ts";
import { button, field, heading, open } from "./support/forms.ts";
import { newCode, newPerson } from "./support/people.ts";
import { test } from "./support/visitor.ts";

test("an emailed code replaces a forgotten password", async ({
  page,
  context,
  signUp,
}) => {
  const { email, password: oldPassword } = await signUp();
  const earlierCodes = await codesSentTo(email);
  const { password: newPassword } = newPerson();
  await context.clearCookies();

  await open(page, "/reset-password");
  await field(page, "Email").fill(email);
  await button(page, "Send code").click();
  await expect(field(page, "Code")).toBeVisible();
  const code = await newCode(email, earlierCodes);
  await field(page, "Code").fill(code);
  await field(page, "New password").fill("only-eleven");
  await button(page, "Set new password").click();
  await expect(field(page, "New password")).toBeFocused();
  await expect(field(page, "New password")).toHaveAccessibleDescription(/\S/);
  await expect(field(page, "Code")).toHaveValue(code);

  await field(page, "New password").fill(newPassword);
  await button(page, "Set new password").click();
  await expect(heading(page)).toHaveText("Sign in");
  await expect(
    page.getByText("Your new password is set. Sign in with it."),
  ).toBeVisible();

  await field(page, "Email").fill(email);
  await field(page, "Password").fill(oldPassword);
  await button(page, "Sign in").click();
  await expect(page.getByRole("alert")).toHaveText(
    "That email and password don't match an account.",
  );
  await field(page, "Password").fill(newPassword);
  await button(page, "Sign in").click();
  await expect(page).toHaveURL("/today");
});
