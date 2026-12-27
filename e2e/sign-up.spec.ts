import { expect } from "@playwright/test";
import {
  button,
  expectProblem,
  field,
  heading,
  open,
} from "./support/forms.ts";
import { newCode, newPerson } from "./support/people.ts";
import { test } from "./support/visitor.ts";

test.use({ timezoneId: "America/New_York" });

test("a visitor signs up with an emailed code after correcting mistakes", async ({
  page,
}) => {
  const { name, email, password } = newPerson();
  const mistyped = "ada at example.com";
  await open(page, "/sign-up");

  await field(page, "Email").fill(mistyped);
  await button(page, "Send code").click();
  await expectProblem(
    field(page, "Email"),
    "Enter an email address, such as name@example.com.",
  );
  await expect(field(page, "Email")).toBeFocused();
  await expect(field(page, "Email")).toHaveValue(mistyped);

  await field(page, "Email").fill(email);
  await button(page, "Send code").click();
  await field(page, "Your name").fill(name);
  await expect(page).toHaveURL("/sign-up");
  await field(page, "Code").fill(await newCode(email));
  await field(page, "Password").fill("only-eleven");
  await button(page, "Create account").click();
  await expect(field(page, "Password")).toBeFocused();
  await expect(field(page, "Password")).toHaveAccessibleDescription(/\S/);
  await expect(field(page, "Your name")).toHaveValue(name);

  await field(page, "Password").fill(password);
  await button(page, "Create account").click();
  await expect(page).toHaveURL("/today");
  await expect(heading(page)).toHaveText("Today");

  await open(page, "/settings");
  await expect(page.getByRole("button", { name: /Time zone/ })).toContainText(
    "New York (America)",
  );
});

test("a wrong code is refused and a new one can be sent", async ({ page }) => {
  const { name, email, password } = newPerson();
  await open(page, "/sign-up");
  await field(page, "Email").fill(email);
  await button(page, "Send code").click();
  await expect(field(page, "Code")).toBeVisible();
  const first = await newCode(email);
  const wrong = String((Number(first) + 1) % 100_000_000).padStart(8, "0");

  await field(page, "Code").fill(wrong);
  await field(page, "Your name").fill(name);
  await field(page, "Password").fill(password);
  await button(page, "Create account").click();
  await expect(field(page, "Code")).toBeFocused();
  await expect(field(page, "Code")).toHaveAccessibleDescription(/\S/);
  await expect(field(page, "Code")).toHaveValue(wrong);
  await expect(field(page, "Your name")).toHaveValue(name);

  await button(page, "Send a new code").click();
  await field(page, "Code").fill(await newCode(email, [first]));
  await field(page, "Your name").fill(name);
  await field(page, "Password").fill(password);
  await button(page, "Create account").click();
  await expect(page).toHaveURL("/today");
});
