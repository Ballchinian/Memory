import { expect, it } from "vitest";
import {
  makeCard,
  makeReviewedCard,
  makeReviewInput,
  makeUser,
  noon,
  savedReviews,
} from "../testing/fixtures.ts";
import { expectSameNotFound, waysToUseACard } from "../testing/not-found.ts";
import { createTopic } from "./create-topic.ts";
import { getTopic } from "./get-topic.ts";
import { hideTopic } from "./hide-topic.ts";
import { listDueCards } from "./list-due-cards.ts";
import { listTopics } from "./list-topics.ts";
import { renameTopic } from "./rename-topic.ts";

it("renames only that topic, without the spaces around the name", async () => {
  const userId = await makeUser();
  const topic = await createTopic({ userId, name: "Capitals" });
  const other = await createTopic({ userId, name: "Rivers" });
  await makeCard(userId, { topicId: topic.id });
  const name = "a".repeat(100);

  const renamed = await renameTopic({
    userId,
    topicId: topic.id,
    name: ` \t${name}\n`,
  });

  expect(renamed).toEqual({ ...topic, name });
  const topics = await listTopics({ userId });
  expect(topics).toHaveLength(2);
  expect(topics).toEqual(expect.arrayContaining([renamed, other]));
  expect(await listDueCards({ userId, now: noon })).toEqual([
    expect.objectContaining({ topicName: name }),
  ]);
});

it.each([
  ["only spaces", " \t\n ", "Enter a name for the topic."],
  ["101 characters long", "a".repeat(101), "Use at most 100 characters."],
])(
  "refuses a new name that is %s and keeps the old",
  async (_, name, message) => {
    const userId = await makeUser();
    const topic = await createTopic({ userId, name: "Capitals" });

    await expect(
      renameTopic({ userId, topicId: topic.id, name }),
    ).rejects.toThrow(message);

    expect(await listTopics({ userId })).toEqual([topic]);
  },
);

it("takes only the deleted topic and its cards out of every list", async () => {
  const userId = await makeUser();
  const { topicId } = await makeCard(userId);
  const other = await makeCard(userId);

  await hideTopic({ userId, topicId, now: noon });

  expect(await listTopics({ userId })).toEqual([
    expect.objectContaining({ id: other.topicId }),
  ]);
  expect((await getTopic({ userId, topicId: other.topicId })).cards).toEqual([
    other,
  ]);
  expect(await listDueCards({ userId, now: noon })).toEqual([
    expect.objectContaining({ cardId: other.id }),
  ]);
});

it.each<
  [string, (ids: { userId: string; topicId: string }) => Promise<unknown>]
>([
  ["getTopic", getTopic],
  ["createCard", ({ userId, topicId }) => makeCard(userId, { topicId })],
  ["renameTopic", (ids) => renameTopic({ ...ids, name: "Back again" })],
  ["hideTopic", (ids) => hideTopic({ ...ids, now: noon })],
])("%s treats a deleted topic as missing", async (_, use) => {
  const userId = await makeUser();
  const topic = await createTopic({ userId, name: "Capitals" });

  await hideTopic({ userId, topicId: topic.id, now: noon });

  await expectSameNotFound((topicId) => use({ userId, topicId }), topic.id);
});

it.each(waysToUseACard)(
  "%s treats a deleted topic's card as missing and its reviews remain",
  async (_, use) => {
    const { userId, card, result } = await makeReviewedCard();
    const now = result.dueAt;
    const input = await makeReviewInput({ userId, cardId: card.id }, { now });
    const reviews = await savedReviews(card.id);

    await hideTopic({ userId, topicId: card.topicId, now });

    await expectSameNotFound((cardId) => use({ ...input, cardId }), card.id);
    expect(await savedReviews(card.id)).toEqual(reviews);
  },
);
