import { expect, type Page } from "@playwright/test";
import {
  answerField,
  comparison,
  createTopic,
  openCardEditor,
  startReview,
  writeCard,
} from "./cards.ts";
import { button, dialog, field, heading, link, open } from "./forms.ts";
import { notFoundPath } from "./pages.ts";
import { newCode, newPerson } from "./people.ts";

type Check = (screen: string) => Promise<void>;

/** Together these walk through every page in every state. */
export const everyScreen: {
  pages: string;
  isSignedIn: boolean;
  visit: (page: Page, check: Check) => Promise<void>;
}[] = [
  { pages: "account pages", isSignedIn: false, visit: visitAccountPages },
  { pages: "topic and card pages", isSignedIn: true, visit: visitTopics },
  { pages: "review pages", isSignedIn: true, visit: visitReview },
];

async function visitAccountPages(page: Page, check: Check) {
  const { name, email, password } = newPerson();

  await open(page, "/sign-up");
  await check("sign-up");
  await button(page, "Send code").click();
  await expect(field(page, "Email")).toBeFocused();
  await check("sign-up, refused email");
  await field(page, "Email").fill(email);
  await button(page, "Send code").click();
  await expect(field(page, "Code")).toBeVisible();
  await check("sign-up, code");
  await button(page, "Create account").click();
  await expect(field(page, "Code")).toBeFocused();
  await check("sign-up, refused code");
  const code = await newCode(email);
  await field(page, "Code").fill(code);
  await field(page, "Your name").fill(name);
  await field(page, "Password").fill(password);
  await button(page, "Create account").click();
  await expect(heading(page)).toHaveText("Today");

  await page.context().clearCookies();
  await open(page, notFoundPath);
  await check("not found, signed out");
  await open(page, "/privacy");
  await check("privacy, signed out");
  await open(page, "/reset-password");
  await check("reset password");
  await field(page, "Email").fill(email);
  await button(page, "Send code").click();
  await expect(field(page, "New password")).toBeVisible();
  await check("reset password, code");
  await field(page, "Code").fill(await newCode(email, [code]));
  await field(page, "New password").fill(`${password}-new`);
  await button(page, "Set new password").click();
  await expect(heading(page)).toHaveText("Sign in");
  await check("sign-in, after a new password");
  await field(page, "Email").fill(email);
  await field(page, "Password").fill(password);
  await button(page, "Sign in").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await check("sign-in, refused");
  await field(page, "Password").fill(`${password}-new`);
  await button(page, "Sign in").click();
  await expect(heading(page)).toHaveText("Today");
}

async function visitTopics(page: Page, check: Check) {
  await open(page, "/today");
  await check("today, no topics");
  await open(page, "/topics");
  await check("topics, none");
  await button(page, "Create topic").click();
  await expect(field(page, "Topic name")).toBeFocused();
  await check("topics, refused name");
  const topicPath = await createTopic(page, "European capitals");
  await check("topic, no cards");
  await open(page, `${topicPath}/cards/new`);
  await check("write a card");
  await button(page, "Save card").click();
  await expect(field(page, "Question")).toBeFocused();
  await check("write a card, refused");
  await writeCapitals(page, topicPath, ["France"]);
  await check("write a card, saved");
  await open(page, topicPath);
  await check("topic");
  await visitEditing(page, check, topicPath);
  await open(page, "/topics");
  await check("topics");
  await open(page, "/today");
  await check("today, cards due");
  await visitSettings(page, check);
}

async function visitEditing(page: Page, check: Check, topicPath: string) {
  await openCardEditor(page, topicPath, "What is the capital of France?");
  await check("edit card");
  await field(page, "Question").fill("");
  await field(page, "Your answer").fill("");
  await button(page, "Save changes").click();
  await expect(field(page, "Question")).toBeFocused();
  await check("edit card, refused");
  await button(page, "Delete card").click();
  await expect(dialog(page, "Delete this card?")).toBeVisible();
  await check("edit card, deleting");

  await open(page, `${topicPath}/edit`);
  await check("edit topic");
  await field(page, "Topic name").fill("");
  await button(page, "Save changes").click();
  await expect(field(page, "Topic name")).toBeFocused();
  await check("edit topic, refused");
  await button(page, "Delete topic").click();
  await expect(dialog(page, "Delete this topic?")).toBeVisible();
  await check("edit topic, deleting");
}

async function writeCapitals(page: Page, topicPath: string, of: string[]) {
  for (const country of of) {
    await writeCard(page, topicPath, {
      question: `What is the capital of ${country}?`,
      answer: `The capital of ${country}`,
    });
  }
}

async function visitReview(page: Page, check: Check) {
  const topicPath = await createTopic(page, "European capitals");
  await writeCapitals(page, topicPath, ["France", "Spain", "Italy"]);
  await startReview(page);
  await check("review, question");
  await button(page, "Check answer").click();
  await expect(answerField(page)).toHaveAccessibleDescription(/Type your/);
  await check("review, refused answer");
  await answerField(page).fill("Paris");
  await button(page, "Check answer").click();
  await expect(comparison(page)).toBeFocused();
  await check("review, comparison");
  await button(page, "Easy").click();
  await expect(page.getByRole("status")).toContainText("Saved.");
  await check("review, next card");
  await answerField(page).fill("Madrid");
  await button(page, "Check answer").click();
  await expect(comparison(page)).toBeVisible();
  const otherTab = await page.context().newPage();
  await startReview(otherTab);
  await answerField(otherTab).fill("Madrid");
  await button(otherTab, "Check answer").click();
  await button(otherTab, "Easy").click();
  await expect(otherTab.getByRole("status")).toContainText("Saved.");
  await otherTab.close();
  await button(page, "Good").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await check("review, already reviewed");
  await startReview(page);
  await button(page, "I don't know").click();
  await expect(button(page, "Continue")).toBeVisible();
  await check("review, answer not known");
  await button(page, "Continue").click();
  await expect(link(page, "Back to Today")).toBeVisible();
  await check("review, nothing left");
  await open(page, "/today");
  await check("today, nothing due");
}

async function visitSettings(page: Page, check: Check) {
  await open(page, "/settings");
  await check("settings");
  await button(page, "Save settings").click();
  await expect(page.getByRole("status")).toHaveText("Settings saved.");
  await check("settings, saved");
  await open(page, "/settings/delete-account");
  await check("delete account");
  await button(page, "Delete account").click();
  await expect(field(page, "Password")).toBeFocused();
  await check("delete account, refused");
  await open(page, "/privacy");
  await check("privacy, signed in");
  await open(page, notFoundPath);
  await check("not found");
}
