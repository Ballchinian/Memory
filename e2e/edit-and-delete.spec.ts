import { expect } from "@playwright/test";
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
  expectProblem,
  field,
  heading,
  link,
  open,
} from "./support/forms.ts";
import { savedReviews } from "./support/saved-reviews.ts";
import { test } from "./support/visitor.ts";

const france = { question: "Capital of France?", answer: "Paris" };
const peru = { question: "Capital of Peru?", answer: "Lima" };

test.describe.configure({ mode: "parallel" });

test("a card's wording can be corrected from its topic", async ({
  page,
  signUp,
}) => {
  await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await writeCard(page, topicPath, france);
  const editPath = await openCardEditor(page, topicPath, france.question);
  expect(editPath).toMatch(/^\/cards\/[^/]+\/edit$/);
  const question = field(page, "Question");
  const answer = field(page, "Your answer");
  await expect(question).toHaveValue(france.question);
  await expect(answer).toHaveValue(france.answer);

  await question.fill(peru.question);
  await answer.fill(" ");
  await button(page, "Save changes").click();
  await expectProblem(answer, "Enter an answer.");
  await expect(answer).toBeFocused();
  await expect(question).toHaveValue(peru.question);

  await answer.fill(peru.answer);
  await button(page, "Save changes").click();
  await expect(page).toHaveURL(topicPath);
  await expect(link(page, `Edit: ${peru.question}`)).toBeVisible();
  await expect(link(page, `Edit: ${france.question}`)).toHaveCount(0);
  await open(page, editPath);
  await expect(question).toHaveValue(peru.question);
  await expect(answer).toHaveValue(peru.answer);
});

test("an edited card is learned again only when that is ticked", async ({
  page,
  signUp,
}) => {
  const { email } = await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await writeCard(page, topicPath, france);
  await startReview(page);
  await answerField(page).fill("Paris");
  await button(page, "Check answer").click();
  await button(page, "Easy").click();
  await expect(page.getByRole("status")).toContainText("Saved.");

  const startAgain = page.getByRole("checkbox", {
    name: "Start learning this card again",
    exact: true,
  });
  await openCardEditor(page, topicPath, france.question);
  await expect(startAgain).not.toBeChecked();
  await field(page, "Question").fill(peru.question);
  await button(page, "Save changes").click();
  await expect(page).toHaveURL(topicPath);
  await open(page, "/today");
  await expect(page.getByText("Nothing is due right now.")).toBeVisible();

  await openCardEditor(page, topicPath, peru.question);
  await page.getByText("Start learning this card again").click();
  await expect(startAgain).toBeChecked();
  await button(page, "Save changes").click();
  await expect(page).toHaveURL(topicPath);
  await open(page, "/today");
  await expect(page.getByText("1 card is due", { exact: true })).toBeVisible();
  expect(await savedReviews(email)).toEqual([
    { question: france.question, rating: "easy", response: { text: "Paris" } },
  ]);
});

for (const thing of ["card", "topic"] as const) {
  test(`deleting a ${thing} can be called off`, async ({ page, signUp }) => {
    await signUp();
    const topicPath = await createTopic(page, "Capitals");
    await writeCard(page, topicPath, france);
    if (thing === "card") {
      await openCardEditor(page, topicPath, france.question);
    } else {
      await open(page, `${topicPath}/edit`);
    }
    const opener = button(page, `Delete ${thing}`);
    const question = dialog(page, `Delete this ${thing}?`);
    const waysOut = [
      () => page.keyboard.press("Escape"),
      () => button(question, `Keep ${thing}`).click(),
    ];

    for (const leave of waysOut) {
      await opener.click();
      await expect(question).toBeVisible();
      await expect(button(question, `Delete ${thing}`)).toBeVisible();
      await leave();
      await expect(question).toBeHidden();
      await expect(opener).toBeFocused();
    }
    await open(page, topicPath);
    await expect(heading(page)).toHaveText("Capitals");
    await expect(link(page, `Edit: ${france.question}`)).toBeVisible();
  });
}

test("a deleted card leaves its topic and its address", async ({
  page,
  signUp,
}) => {
  await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await writeCard(page, topicPath, france);
  await writeCard(page, topicPath, peru);
  const editPath = await openCardEditor(page, topicPath, france.question);

  await button(page, "Delete card").click();
  await button(dialog(page, "Delete this card?"), "Delete card").click();

  await expect(page).toHaveURL(topicPath);
  await expect(link(page, `Edit: ${peru.question}`)).toBeVisible();
  await expect(link(page, `Edit: ${france.question}`)).toHaveCount(0);
  await expectNotFound(page, editPath);
});

test("a topic can be renamed from its page", async ({ page, signUp }) => {
  await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await link(page, "Edit topic").click();
  await expect(page).toHaveURL(`${topicPath}/edit`);
  await expect(heading(page)).toHaveText("Edit topic");
  const name = field(page, "Topic name");
  await expect(name).toHaveValue("Capitals");

  await name.fill(" ");
  await button(page, "Save changes").click();
  await expectProblem(name, "Enter a name for the topic.");

  await name.fill("World capitals");
  await button(page, "Save changes").click();
  await expect(page).toHaveURL(topicPath);
  await expect(heading(page)).toHaveText("World capitals");
});

test("a deleted topic takes its cards and addresses with it", async ({
  page,
  signUp,
}) => {
  await signUp();
  await createTopic(page, "Rivers");
  const topicPath = await createTopic(page, "Capitals");
  await writeCard(page, topicPath, france);
  const cardEditPath = await openCardEditor(page, topicPath, france.question);

  await open(page, `${topicPath}/edit`);
  await button(page, "Delete topic").click();
  await button(dialog(page, "Delete this topic?"), "Delete topic").click();

  await expect(page).toHaveURL("/topics");
  await expect(link(page, "Rivers")).toBeVisible();
  await expect(link(page, "Capitals")).toHaveCount(0);
  for (const path of [
    topicPath,
    `${topicPath}/edit`,
    `${topicPath}/cards/new`,
    cardEditPath,
  ]) {
    await expectNotFound(page, path);
  }
});

test("a card just rated can be edited or deleted without leaving the review", async ({
  page,
  signUp,
}) => {
  const { email } = await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await writeCard(page, topicPath, france);
  await writeCard(page, topicPath, peru);
  const editLink = link(page, "Edit that card");
  const rate = async (rating: string) => {
    await answerField(page).fill("My answer");
    await button(page, "Check answer").click();
    await expect(editLink).toHaveCount(0);
    await button(page, rating).click();
  };

  await startReview(page);
  await expect(editLink).toHaveCount(0);
  await rate("Easy");
  await editLink.click();
  await expect(field(page, "Question")).toHaveValue(france.question);
  await link(page, "Back to review").click();
  await expect(page.getByText(peru.question)).toBeVisible();
  await page.goBack();
  await field(page, "Question").fill("   ");
  await button(page, "Save changes").click();
  await expectProblem(field(page, "Question"), "Enter a question.");
  await field(page, "Question").fill("Which city is the capital of France?");
  await button(page, "Save changes").click();
  await expect(page).toHaveURL("/review");
  await expect(page.getByText(peru.question)).toBeVisible();

  await rate("Good");
  await editLink.click();
  await expect(field(page, "Question")).toHaveValue(peru.question);
  await button(page, "Delete card").click();
  await button(dialog(page, "Delete this card?"), "Delete card").click();
  await expect(page).toHaveURL("/review");
  await expect(
    page.getByText("Nothing is left to review right now."),
  ).toBeVisible();
  const response = { text: "My answer" };
  expect(await savedReviews(email)).toEqual([
    { question: france.question, rating: "easy", response },
    { question: peru.question, rating: "good", response },
  ]);
});
