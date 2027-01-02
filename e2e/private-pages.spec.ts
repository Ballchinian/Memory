import { expect, type Locator } from "@playwright/test";
import {
  answerField,
  createTopic,
  openCardEditor,
  startReview,
  writeCard,
} from "./support/cards.ts";
import {
  button,
  dialog,
  expectNotFound,
  field,
  heading,
  link,
  open,
} from "./support/forms.ts";
import { savedReviews } from "./support/saved-reviews.ts";
import { recordTraffic } from "./support/traffic.ts";
import { test } from "./support/visitor.ts";

const card = { question: "Capital of France?", answer: "Paris-on-Seine" };

test("a signed-out visitor is sent from every private page to sign in", async ({
  page,
  context,
  signUp,
}) => {
  await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await writeCard(page, topicPath, card);
  const cardEditPath = await openCardEditor(page, topicPath, card.question);
  await context.clearCookies();
  for (const path of [
    "/today",
    "/topics",
    topicPath,
    `${topicPath}/cards/new`,
    `${topicPath}/edit`,
    cardEditPath,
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

  const sendSignedOut = async (send: Locator) => {
    await context.clearCookies();
    await send.click();
    await expect(page, String(send)).toHaveURL("/sign-in");
    await context.addCookies(cookies);
  };

  await open(page, "/topics");
  await field(page, "Topic name").fill("Sent too late");
  await sendSignedOut(button(page, "Create topic"));

  await open(page, `${topicPath}/cards/new`);
  await field(page, "Question").fill("Sent too late?");
  await field(page, "Your answer").fill("Yes");
  await sendSignedOut(button(page, "Save card"));

  await openCardEditor(page, topicPath, card.question);
  await field(page, "Question").fill("Sent too late?");
  await sendSignedOut(button(page, "Save changes"));

  await open(page, `${topicPath}/edit`);
  await button(page, "Delete topic").click();
  await sendSignedOut(
    button(dialog(page, "Delete this topic?"), "Delete topic"),
  );

  await open(page, "/settings");
  await sendSignedOut(button(page, "Save settings"));

  await startReview(page);
  const traffic = recordTraffic(page);
  await answerField(page).fill("Lyon");
  await sendSignedOut(button(page, "Check answer"));
  expect(await traffic.received()).not.toContain(card.answer);

  await open(page, "/topics");
  await expect(page.getByRole("link", { name: "Capitals" })).toBeVisible();
  await expect(page.getByText("Sent too late")).toHaveCount(0);
  await open(page, topicPath);
  await expect(link(page, `Edit: ${card.question}`)).toBeVisible();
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
  const editForm = await context.newPage();
  const cardEditPath = await openCardEditor(editForm, topicPath, card.question);
  const topicForm = await context.newPage();
  await open(topicForm, `${topicPath}/edit`);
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
  await field(editForm, "Question").fill("Slipped in?");
  await button(editForm, "Save changes").click();
  await expect(heading(editForm)).toHaveText("Page not found");
  await button(topicForm, "Delete topic").click();
  await button(dialog(topicForm, "Delete this topic?"), "Delete topic").click();
  await expect(heading(topicForm)).toHaveText("Page not found");

  await expectNotFound(page, topicPath);
  await expectNotFound(page, `${topicPath}/cards/new`);
  await expectNotFound(page, `${topicPath}/edit`);
  await expectNotFound(page, cardEditPath);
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
  await expect(link(page, `Edit: ${card.question}`)).toBeVisible();
  await expect(page.getByText("Slipped in?")).toHaveCount(0);
  expect(await savedReviews(owner.email)).toEqual([]);
});

test("a missing topic or card and a badly formed address are not found", async ({
  page,
  signUp,
}) => {
  await signUp();
  for (const id of ["00000000-0000-4000-8000-000000000000", "not-an-id"]) {
    await expectNotFound(page, `/topics/${id}`);
    await expectNotFound(page, `/topics/${id}/cards/new`);
    await expectNotFound(page, `/topics/${id}/edit`);
    await expectNotFound(page, `/cards/${id}/edit`);
  }
});
