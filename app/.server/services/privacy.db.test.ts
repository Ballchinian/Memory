import { expect, it } from "vitest";
import { pool } from "../db/client.ts";
import {
  makeCard,
  makeReviewedCard,
  makeReviewInput,
  makeUser,
  noon,
  savedReviews,
  savedSchedule,
} from "../testing/fixtures.ts";
import { expectSameNotFound } from "../testing/not-found.ts";
import { createTopic } from "./create-topic.ts";
import { getCard } from "./get-card.ts";
import { getSettings } from "./get-settings.ts";
import { getTopic } from "./get-topic.ts";
import { hideCard } from "./hide-card.ts";
import { hideTopic } from "./hide-topic.ts";
import { listDueCards } from "./list-due-cards.ts";
import { listTopics } from "./list-topics.ts";
import { recordReview } from "./record-review.ts";
import { renameTopic } from "./rename-topic.ts";
import { updateCard } from "./update-card.ts";
import { updateSettings } from "./update-settings.ts";

it("lists only the user's own topics and due cards", async () => {
  const [mine, theirs] = [await makeUser(), await makeUser()];
  const myCard = await makeCard(mine);
  await makeCard(theirs);

  expect(await listTopics({ userId: mine })).toEqual([
    expect.objectContaining({ id: myCard.topicId }),
  ]);
  expect(await listDueCards({ userId: mine, now: noon })).toEqual([
    expect.objectContaining({ cardId: myCard.id }),
  ]);
});

it("changes only the user's own settings", async () => {
  const [mine, theirs] = [await makeUser(), await makeUser()];
  const settings = { targetRecall: 0.86, timeZone: "Asia/Tokyo" };
  await updateSettings({ userId: theirs, settings });

  await updateSettings({
    userId: mine,
    settings: { targetRecall: 0.95, timeZone: "Europe/London" },
  });

  expect(await getSettings({ userId: theirs })).toEqual(settings);
});

it("hides someone else's topic as if it did not exist", async () => {
  const [mine, theirs] = [await makeUser(), await makeUser()];
  const topic = await createTopic({ userId: theirs, name: "Private" });

  await expectSameNotFound(
    (topicId) => getTopic({ userId: mine, topicId }),
    topic.id,
  );
});

it("adds no card to someone else's topic, as if it did not exist", async () => {
  const [mine, theirs] = [await makeUser(), await makeUser()];
  const topic = await createTopic({ userId: theirs, name: "Private" });

  await expectSameNotFound((topicId) => makeCard(mine, { topicId }), topic.id);

  expect(await getTopic({ userId: theirs, topicId: topic.id })).toEqual({
    ...topic,
    cards: [],
  });
});

it.each<
  [string, (ids: { userId: string; topicId: string }) => Promise<unknown>]
>([
  ["rename", (ids) => renameTopic({ ...ids, name: "Mine now" })],
  ["delete", (ids) => hideTopic({ ...ids, now: noon })],
])("can't %s someone else's topic", async (_, change) => {
  const [mine, theirs] = [await makeUser(), await makeUser()];
  const topic = await createTopic({ userId: theirs, name: "Private" });

  await expectSameNotFound(
    (topicId) => change({ userId: mine, topicId }),
    topic.id,
  );

  expect(await listTopics({ userId: theirs })).toEqual([topic]);
});

it.each<
  [string, (ids: { userId: string; cardId: string }) => Promise<unknown>]
>([
  ["open", getCard],
  [
    "edit",
    (ids) =>
      updateCard({
        ...ids,
        content: { question: "Mine now?", answer: "Yes" },
        startAgain: true,
        now: noon,
      }),
  ],
  ["delete", (ids) => hideCard({ ...ids, now: noon })],
])("can't %s someone else's card", async (_, use) => {
  const [mine, theirs] = [await makeUser(), await makeUser()];
  const card = await makeCard(theirs);
  const before = await savedSchedule(card.id);

  await expectSameNotFound((cardId) => use({ userId: mine, cardId }), card.id);

  const { cards } = await getTopic({ userId: theirs, topicId: card.topicId });
  expect(cards).toEqual([card]);
  expect(await savedSchedule(card.id)).toEqual(before);
});

it.each([
  ["the current", 0],
  ["a wrong", 1],
])(
  "reviews no card of someone else's, given %s revision",
  async (_, offset) => {
    const [mine, theirs] = [await makeUser(), await makeUser()];
    const { id } = await makeCard(theirs);
    const input = await makeReviewInput({ userId: theirs, cardId: id });
    const before = await savedSchedule(id);

    await expectSameNotFound(
      (cardId) =>
        recordReview({
          ...input,
          userId: mine,
          cardId,
          revision: input.revision + offset,
        }),
      id,
    );

    expect(await savedReviews(id)).toEqual([]);
    expect(await savedSchedule(id)).toEqual(before);
  },
);

it("does not return someone else's review when it is sent again", async () => {
  const theirs = await makeReviewedCard();
  const mine = await makeUser();

  await expectSameNotFound(
    (cardId) => recordReview({ ...theirs.input, userId: mine, cardId }),
    theirs.card.id,
  );
});

it("changes nothing when a review reuses the id of someone else's", async () => {
  const theirs = await makeReviewedCard();
  const theirReviews = await savedReviews(theirs.card.id);
  const theirSchedule = await savedSchedule(theirs.card.id);
  const userId = await makeUser();
  const { id: cardId } = await makeCard(userId);
  const mySchedule = await savedSchedule(cardId);
  const input = await makeReviewInput(
    { userId, cardId },
    { reviewId: theirs.input.reviewId, rating: "easy" },
  );

  await expect(recordReview(input)).rejects.toThrow();

  expect(await savedReviews(cardId)).toEqual([]);
  expect(await savedSchedule(cardId)).toEqual(mySchedule);
  expect(await savedReviews(theirs.card.id)).toEqual(theirReviews);
  expect(await savedSchedule(theirs.card.id)).toEqual(theirSchedule);
});

it("can't attach a card to another user's topic with SQL", async () => {
  const [mine, theirs] = [await makeUser(), await makeUser()];
  const card = await makeCard(mine);
  const topic = await createTopic({ userId: theirs, name: "Private" });

  await expect(
    pool.query("UPDATE cards SET topic_id = $1 WHERE id = $2", [
      topic.id,
      card.id,
    ]),
  ).rejects.toThrow();
});

it("can't point a schedule at another user's card with SQL", async () => {
  const [mine, theirs] = [await makeUser(), await makeUser()];
  const card = await makeCard(theirs);

  await expect(
    pool.query("UPDATE card_schedules SET user_id = $1 WHERE card_id = $2", [
      mine,
      card.id,
    ]),
  ).rejects.toThrow();
});

it("can't point a review at another user's card with SQL", async () => {
  const theirs = await makeReviewedCard();
  const mine = await makeUser();
  const copyReviewAs = (userId: string) =>
    pool.query(
      `INSERT INTO reviews
         (id, user_id, card_id, card_version, reviewed_at, response,
          rating, duration_ms, log)
       SELECT gen_random_uuid(), $1, card_id, card_version,
         reviewed_at + interval '1 minute', response, rating, duration_ms, log
       FROM reviews WHERE id = $2`,
      [userId, theirs.input.reviewId],
    );

  await expect(copyReviewAs(mine)).rejects.toThrow();
  await expect(copyReviewAs(theirs.userId)).resolves.toMatchObject({
    rowCount: 1,
  });
});
