import { expect, type Page } from "@playwright/test";
import { button, field, heading, link, open } from "./forms.ts";

export type NewCard = { question: string; answer: string };

/** Creates a topic through the screens and returns its address. */
export async function createTopic(page: Page, name: string) {
  await open(page, "/topics");
  await field(page, "Topic name").fill(name);
  await button(page, "Create topic").click();
  await expect(heading(page)).toHaveText(name);
  return new URL(page.url()).pathname;
}

export async function writeCard(
  page: Page,
  topicPath: string,
  { question, answer }: NewCard,
) {
  await open(page, `${topicPath}/cards/new`);
  await field(page, "Question").fill(question);
  await field(page, "Your answer").fill(answer);
  await button(page, "Save card").click();
  await expect(page.getByRole("status")).toHaveText(
    "Card saved. It's due now.",
  );
}

/** Opens a card's edit page from its topic and returns its address. */
export async function openCardEditor(
  page: Page,
  topicPath: string,
  question: string,
) {
  await open(page, topicPath);
  await link(page, `Edit: ${question}`).click();
  await expect(heading(page)).toHaveText("Edit card");
  return new URL(page.url()).pathname;
}

export async function startReview(page: Page) {
  await open(page, "/today");
  await link(page, "Start review").click();
  await expect(heading(page)).toHaveText(/^Review: /);
}

export function answerField(page: Page) {
  return page.getByRole("textbox", { name: "Your answer", exact: true });
}

export function comparison(page: Page) {
  return page.getByRole("region", { name: "Compare your answer", exact: true });
}
