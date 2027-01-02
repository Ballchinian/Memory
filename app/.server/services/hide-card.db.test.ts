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
import { getTopic } from "./get-topic.ts";
import { hideCard } from "./hide-card.ts";
import { listDueCards } from "./list-due-cards.ts";

it("takes only that card out of its topic and the due list", async () => {
  const userId = await makeUser();
  const { id: cardId, topicId } = await makeCard(userId);
  const other = await makeCard(userId, { topicId });

  expect(await hideCard({ userId, cardId, now: noon })).toEqual({ topicId });

  expect((await getTopic({ userId, topicId })).cards).toEqual([other]);
  expect(await listDueCards({ userId, now: noon })).toEqual([
    expect.objectContaining({ cardId: other.id }),
  ]);
});

it.each(waysToUseACard)(
  "%s treats a deleted card as missing and its reviews remain",
  async (_, use) => {
    const { userId, card, result } = await makeReviewedCard();
    const now = result.dueAt;
    const input = await makeReviewInput({ userId, cardId: card.id }, { now });
    const reviews = await savedReviews(card.id);

    await hideCard({ userId, cardId: card.id, now });

    await expectSameNotFound((cardId) => use({ ...input, cardId }), card.id);
    expect(await savedReviews(card.id)).toEqual(reviews);
  },
);
