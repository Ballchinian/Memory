import { expect, it } from "vitest";
import { makeUser, noon } from "../testing/fixtures.ts";
import { createCard } from "./create-card.ts";
import { createTopic } from "./create-topic.ts";
import { getTopic } from "./get-topic.ts";
import { listDueCards } from "./list-due-cards.ts";

it("saves the question and the answer in the chosen topic", async () => {
  const userId = await makeUser();
  const topic = await createTopic({ userId, name: "Capitals" });
  const content = { question: "Capital of Peru?", answer: "Lima" };

  const card = await createCard({
    userId,
    topicId: topic.id,
    method: "recall",
    content,
    now: noon,
  });

  expect(card).toMatchObject({
    userId,
    topicId: topic.id,
    method: "recall",
    content,
  });
});

it.each([
  ["a blank question", { question: "  ", answer: "Lima" }],
  ["a blank answer", { question: "Capital of Peru?", answer: " \n" }],
  ["no answer", { question: "Capital of Peru?" }],
  ["no content", null],
])("refuses a card with %s and saves nothing", async (_, content) => {
  const userId = await makeUser();
  const topic = await createTopic({ userId, name: "Capitals" });

  await expect(
    createCard({
      userId,
      topicId: topic.id,
      method: "recall",
      content,
      now: noon,
    }),
  ).rejects.toThrow();

  const { cards } = await getTopic({ userId, topicId: topic.id });
  expect(cards).toEqual([]);
  expect(await listDueCards({ userId, now: noon })).toEqual([]);
});
