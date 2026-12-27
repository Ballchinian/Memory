import { expect } from "@playwright/test";
import { createTopic, writeCard } from "./support/cards.ts";
import {
  button,
  expectProblem,
  field,
  heading,
  link,
  open,
} from "./support/forms.ts";
import { recordTraffic } from "./support/traffic.ts";
import { test } from "./support/visitor.ts";

test("someone new is led to their first topic", async ({ page, signUp }) => {
  const name = 'Été & <b>"co"</b>';
  await signUp();
  await open(page, "/today");
  await expect(page.getByText("Nothing is due right now.")).toBeVisible();
  await expect(link(page, "Start review")).toHaveCount(0);
  await link(page, "Create your first topic").click();
  await expect(page).toHaveURL("/topics");
  await expect(page.getByText("You have no topics yet.")).toBeVisible();

  await field(page, "Topic name").fill("   ");
  await button(page, "Create topic").click();
  await expectProblem(field(page, "Topic name"), "Enter a name for the topic.");
  await expect(field(page, "Topic name")).toBeFocused();
  await expect(field(page, "Topic name")).toHaveValue("   ");

  await field(page, "Topic name").fill(name);
  await button(page, "Create topic").click();
  await expect(heading(page)).toHaveText(name);
  await expect(page.getByText("This topic has no cards yet.")).toBeVisible();
  const topicUrl = page.url();

  await open(page, "/topics");
  await expect(page.getByText("You have no topics yet.")).toHaveCount(0);
  await link(page, name).click();
  await expect(page).toHaveURL(topicUrl);
  await open(page, "/today");
  await expect(link(page, "Create your first topic")).toHaveCount(0);
});

test("cards are written one after another and are due straight away", async ({
  page,
  signUp,
}) => {
  await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await link(page, "Write a card").click();
  await expect(page).toHaveURL(`${topicPath}/cards/new`);
  const question = field(page, "Question");
  const answer = field(page, "Your answer");
  const status = page.getByRole("status");

  await button(page, "Save card").click();
  await expectProblem(question, "Enter a question.");
  await expectProblem(answer, "Enter an answer.");
  await expect(question).toBeFocused();

  await question.fill("Capital of France?");
  await answer.fill(" ");
  await button(page, "Save card").click();
  await expectProblem(answer, "Enter an answer.");
  await expect(answer).toBeFocused();
  await expect(question).toHaveValue("Capital of France?");
  await expect(page.getByText("Enter a question.")).toHaveCount(0);

  await answer.fill("Paris");
  await answer.press("End");
  await answer.press("Enter");
  await answer.pressSequentially("on the Seine");
  await expect(answer).toHaveValue("Paris\non the Seine");
  await button(page, "Save card").click();
  await expect(status).toHaveText("Card saved. It's due now.");
  await expect(question).toBeFocused();
  await expect(question).toHaveValue("");
  await expect(answer).toHaveValue("");
  await expect(page).toHaveURL(`${topicPath}/cards/new`);

  const otherTab = await page.context().newPage();
  await open(otherTab, "/today");
  await expect(
    otherTab.getByText("1 card is due", { exact: true }),
  ).toBeVisible();

  await question.fill("Capital of Peru?");
  await button(page, "Save card").click();
  await expectProblem(answer, "Enter an answer.");
  await expect(question).toHaveValue("Capital of Peru?");
  await answer.fill("Lima");
  await button(page, "Save card").click();
  await expect(question).toHaveValue("");
  await expect(question).toBeFocused();
  await expect(status).toHaveText("Card saved. It's due now.");
  await otherTab.reload();
  await expect(
    otherTab.getByText("2 cards are due", { exact: true }),
  ).toBeVisible();
});

test("pressing the button again while waiting creates one topic", async ({
  page,
  signUp,
}) => {
  await signUp();
  await open(page, "/topics");
  await field(page, "Topic name").fill("Capitals");
  const { promise: pressedAgain, resolve: showAnswer } =
    Promise.withResolvers<void>();
  await page.route("**/topics.data", async (route) => {
    const response = await route.fetch();
    await pressedAgain;
    await route.fulfill({ response });
  });
  const sent = page.waitForRequest("**/topics.data");
  await button(page, "Create topic").click();
  await sent;
  await button(page, "Create topic").click();
  showAnswer();
  await expect(heading(page)).toHaveText("Capitals");
  await open(page, "/topics");
  await expect(link(page, "Capitals")).toHaveCount(1);
});

test("a topic lists its questions and never sends their answers", async ({
  page,
  signUp,
}) => {
  await signUp();
  const topicPath = await createTopic(page, "Capitals");
  const card = { question: "Capital of France?", answer: "Paris-on-Seine" };
  await writeCard(page, topicPath, card);

  const traffic = recordTraffic(page);
  await open(page, topicPath);
  await expect(page.getByText(card.question)).toBeVisible();
  await expect(page.getByText("This topic has no cards yet.")).toHaveCount(0);
  const received = await traffic.received();
  expect(received).toContain(card.question);
  expect(received).not.toContain(card.answer);
  expect(await page.content()).not.toContain(card.answer);
});
