import { expect, it } from "vitest";
import { makeCard, makeUser } from "../testing/fixtures.ts";
import { createTopic } from "./create-topic.ts";
import { getTopic } from "./get-topic.ts";
import { listTopics } from "./list-topics.ts";

it("saves a topic with the spaces around its name removed", async () => {
  const userId = await makeUser();

  const topic = await createTopic({ userId, name: "  World  capitals \n" });

  expect(topic).toMatchObject({ userId, name: "World  capitals" });
  expect(await listTopics({ userId })).toEqual([topic]);
});

it("accepts a name of 100 characters, not counting surrounding spaces", async () => {
  const userId = await makeUser();
  const name = "a".repeat(100);

  const topic = await createTopic({ userId, name: `  ${name}  ` });

  expect(topic.name).toBe(name);
});

it.each([
  ["empty", ""],
  ["only spaces", " \t\n "],
  ["101 characters long", "a".repeat(101)],
])("refuses a name that is %s and saves no topic", async (_, name) => {
  const userId = await makeUser();

  await expect(createTopic({ userId, name })).rejects.toThrow();

  expect(await listTopics({ userId })).toEqual([]);
});

it("shows a topic with its own cards and no others", async () => {
  const userId = await makeUser();
  const topic = await createTopic({ userId, name: "Capitals" });
  const card = await makeCard(userId, { topicId: topic.id });
  await makeCard(userId);

  expect(await getTopic({ userId, topicId: topic.id })).toEqual({
    ...topic,
    cards: [card],
  });
});
