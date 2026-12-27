import { expect } from "@playwright/test";
import {
  button,
  expectProblem,
  field,
  heading,
  link,
  open,
} from "./support/forms.ts";
import { newPerson } from "./support/people.ts";
import { queryDatabase } from "./support/test-database.ts";
import { test } from "./support/visitor.ts";

test("a wrong password and an unknown email look the same, and the right pair signs in", async ({
  page,
  context,
  signUp,
}) => {
  const { email, password } = await signUp();
  await context.clearCookies();
  await open(page, "/sign-in");
  const unknown = newPerson();

  for (const wrong of [{ email, password: unknown.password }, unknown]) {
    await field(page, "Email").fill(wrong.email);
    await field(page, "Password").fill(wrong.password);
    const answered = page.waitForResponse(
      (response) => response.request().method() === "POST",
    );
    await button(page, "Sign in").click();
    await answered;
    await expect(page.getByRole("alert")).toHaveText(
      "That email and password don't match an account.",
    );
    await expect(field(page, "Email")).toHaveValue(wrong.email);
  }

  await field(page, "Email").fill(email);
  await field(page, "Password").fill(password);
  await button(page, "Sign in").click();
  await expect(page).toHaveURL("/today");
  await expect(heading(page)).toHaveText("Today");

  for (const path of ["/", "/sign-in", "/sign-up"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL("/today");
  }
});

test("signing in without an email address points to the field", async ({
  page,
}) => {
  await open(page, "/sign-in");
  await button(page, "Sign in").click();
  await expectProblem(
    field(page, "Email"),
    "Enter an email address, such as name@example.com.",
  );
  await expect(field(page, "Email")).toBeFocused();
});

test("the sign-in page leads to sign-up and to a password reset", async ({
  page,
}) => {
  await open(page, "/sign-in");
  await link(page, "Create an account").click();
  await expect(page).toHaveURL("/sign-up");
  await open(page, "/sign-in");
  await link(page, "Forgotten your password?").click();
  await expect(page).toHaveURL("/reset-password");
});

test("someone who keeps visiting stays signed in", async ({
  page,
  context,
  signUp,
}) => {
  const { email } = await signUp();
  const cookieEnds = async () =>
    Math.max(...(await context.cookies()).map(({ expires }) => expires));
  const signedInUntil = await cookieEnds();

  const twoDaysOld = await queryDatabase(
    `UPDATE session SET expires_at = expires_at - interval '2 days'
     FROM "user" WHERE "user".id = session.user_id AND "user".email = $1
     RETURNING session.id`,
    [email],
  );
  expect(twoDaysOld).toHaveLength(1);
  await page.waitForTimeout(1100);
  await open(page, "/today");
  expect(await cookieEnds()).toBeGreaterThan(signedInUntil);
});
