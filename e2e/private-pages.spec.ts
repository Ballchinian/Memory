import { expect, type Page } from "@playwright/test";
import {
  answerField,
  createTopic,
  startReview,
  writeCard,
} from "./support/cards.ts";
import { button, field, heading, open } from "./support/forms.ts";
import { savedReviews } from "./support/saved-reviews.ts";
import { recordTraffic } from "./support/traffic.ts";
import { test } from "./support/visitor.ts";

const card = { question: "Capital of France?", answer: "Paris-on-Seine" };

async function expectNotFound(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(404);
  await expect(heading(page)).toHaveText("Page not found");
}

test("a signed-out visitor is sent from every private page to sign in", async ({
  page,
  context,
  signUp,
}) => {
  await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await context.clearCookies();
  for (const path of [
    "/today",
    "/topics",
    topicPath,
    `${topicPath}/cards/new`,
    "/review",
    "/settings",
    "/settings/delete-account",
  ]) {
    await page.goto(path);
    await expect(page, path).toHaveURL("/sign-in");
  }
});

test("a form sent after signing out goes to sign in and changes nothing", async ({
  page,
  context,
  signUp,
}) => {
  const { email } = await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await writeCard(page, topicPath, card);
  const cookies = await context.cookies();

  const sendSignedOut = async (name: string) => {
    await context.clearCookies();
    await button(page, name).click();
    await expect(page, name).toHaveURL("/sign-in");
    await context.addCookies(cookies);
  };

  await open(page, "/topics");
  await field(page, "Topic name").fill("Sent too late");
  await sendSignedOut("Create topic");

  await open(page, `${topicPath}/cards/new`);
  await field(page, "Question").fill("Sent too late?");
  await field(page, "Your answer").fill("Yes");
  await sendSignedOut("Save card");

  await open(page, "/settings");
  await sendSignedOut("Save settings");

  await startReview(page);
  const traffic = recordTraffic(page);
  await answerField(page).fill("Lyon");
  await sendSignedOut("Check answer");
  expect(await traffic.received()).not.toContain(card.answer);

  await open(page, "/topics");
  await expect(page.getByRole("link", { name: "Capitals" })).toBeVisible();
  await expect(page.getByText("Sent too late")).toHaveCount(0);
  await open(page, topicPath);
  await expect(page.getByText(card.question)).toBeVisible();
  await expect(page.getByText("Sent too late?")).toHaveCount(0);
  expect(await savedReviews(email)).toEqual([]);
});

test("one person can't see or use another's topics and cards", async ({
  page,
  context,
  signUp,
}) => {
  const owner = await signUp();
  const topicPath = await createTopic(page, "Private capitals");
  await writeCard(page, topicPath, card);
  const ownerCookies = await context.cookies();
  await startReview(page);
  const cardForm = await context.newPage();
  await open(cardForm, `${topicPath}/cards/new`);
  await context.clearCookies();
  await signUp();

  const traffic = recordTraffic(page);
  await answerField(page).fill("Lyon");
  const answered = page.waitForResponse(
    (response) => response.request().method() === "POST",
  );
  await button(page, "Check answer").click();
  await (await answered).finished();
  expect(await traffic.received()).not.toContain(card.answer);
  expect(await page.content()).not.toContain(card.answer);

  await field(cardForm, "Question").fill("Slipped in?");
  await field(cardForm, "Your answer").fill("Yes");
  await button(cardForm, "Save card").click();
  await expect(heading(cardForm)).toHaveText("Page not found");

  await expectNotFound(page, topicPath);
  await expectNotFound(page, `${topicPath}/cards/new`);
  await open(page, "/topics");
  await expect(page.getByText("You have no topics yet.")).toBeVisible();
  await expect(page.getByText("Private capitals")).toHaveCount(0);
  await open(page, "/today");
  await expect(page.getByText("Nothing is due right now.")).toBeVisible();
  await open(page, "/review");
  await expect(
    page.getByText("Nothing is left to review right now."),
  ).toBeVisible();

  await context.clearCookies();
  await context.addCookies(ownerCookies);
  await open(page, topicPath);
  await expect(page.getByText(card.question)).toBeVisible();
  await expect(page.getByText("Slipped in?")).toHaveCount(0);
  expect(await savedReviews(owner.email)).toEqual([]);
});

test("a missing topic and a badly formed address are not found", async ({
  page,
  signUp,
}) => {
  await signUp();
  for (const id of ["00000000-0000-4000-8000-000000000000", "not-an-id"]) {
    await expectNotFound(page, `/topics/${id}`);
    await expectNotFound(page, `/topics/${id}/cards/new`);
  }
});
