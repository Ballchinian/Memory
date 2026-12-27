import { expect, type Locator, type Page } from "@playwright/test";
import { answerField, comparison } from "./support/cards.ts";
import { button, field, heading, link, open } from "./support/forms.ts";
import { minutesAfter, promisedTime } from "./support/next-due.ts";
import { newCode, newPerson } from "./support/people.ts";
import { test } from "./support/visitor.ts";

// London shares UTC's clock on these winter dates, as promisedTime needs.
test.use({ timezoneId: "Europe/London" });
const noon = new Date("2026-01-01T12:00:00.000Z");

async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let presses = 0; presses < 40; presses += 1) {
    const focused = await target.evaluate(
      (element) => element === document.activeElement,
    );
    if (focused) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab never reached ${target}`);
}

async function press(page: Page, target: Locator) {
  await tabTo(page, target);
  await page.keyboard.press("Enter");
}

async function type(page: Page, label: string, text: string) {
  await tabTo(page, field(page, label));
  await page.keyboard.type(text);
}

test("someone signs up, writes a card, reviews it and sees it come back, by keyboard alone", async ({
  page,
  moveClock,
}) => {
  const { name, email, password } = newPerson();
  const question = "What is the capital of France?";
  await moveClock(noon);

  await test.step("sign up", async () => {
    await open(page, "/sign-up");
    await type(page, "Email", email);
    await press(page, button(page, "Send code"));
    await expect(field(page, "Code")).toBeVisible();
    await type(page, "Code", await newCode(email));
    await type(page, "Your name", name);
    await type(page, "Password", password);
    await press(page, button(page, "Create account"));
    await expect(heading(page)).toHaveText("Today");
  });

  await test.step("create a topic and write a card", async () => {
    await press(page, link(page, "Create your first topic"));
    await expect(heading(page)).toHaveText("Topics");
    await type(page, "Topic name", "European capitals");
    await press(page, button(page, "Create topic"));
    await expect(heading(page)).toHaveText("European capitals");
    await press(page, link(page, "Write a card"));
    await expect(heading(page)).toHaveText("Write a card");
    await type(page, "Question", question);
    await type(page, "Your answer", "Paris");
    await press(page, button(page, "Save card"));
    await expect(page.getByRole("status")).toHaveText(
      "Card saved. It's due now.",
    );
  });

  const promise = await test.step("review the card", async () => {
    await press(page, link(page, "Today"));
    await expect(
      page.getByText("1 card is due", { exact: true }),
    ).toBeVisible();
    await press(page, link(page, "Start review"));
    await expect(heading(page)).toHaveText("Review: European capitals");
    await expect(page.getByText(question)).toBeVisible();
    await tabTo(page, answerField(page));
    await page.keyboard.type("Lyon");
    await page.keyboard.press("Enter");
    await expect(comparison(page)).toBeFocused();
    await expect(comparison(page)).toContainText("Lyon");
    await expect(comparison(page)).toContainText("Paris");
    await page.keyboard.press("3");
    await expect(page.getByRole("status")).toContainText("next due");
    const status = await page.getByRole("status").innerText();
    await press(page, link(page, "Back to Today"));
    await expect(page.getByText("Nothing is due right now.")).toBeVisible();
    return promisedTime(status, noon);
  });

  await test.step("see the card come back when promised", async () => {
    await moveClock(minutesAfter(promise, -1));
    await page.reload();
    await expect(page.getByText("Nothing is due right now.")).toBeVisible();
    await expect(link(page, "Start review")).toHaveCount(0);

    // A label shows whole minutes, so the exact time may be seconds later.
    await moveClock(minutesAfter(promise, 1));
    await open(page, "/today");
    await expect(
      page.getByText("1 card is due", { exact: true }),
    ).toBeVisible();
    await press(page, link(page, "Start review"));
    await expect(page.getByText(question)).toBeVisible();
  });
});
