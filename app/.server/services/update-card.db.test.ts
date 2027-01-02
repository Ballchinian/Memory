import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { ZodError } from "zod";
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
import { checkAnswer } from "./check-answer.ts";
import { createCard } from "./create-card.ts";
import { StaleReviewError } from "./errors.ts";
import { getCard } from "./get-card.ts";
import { getTopic } from "./get-topic.ts";
import { listDueCards } from "./list-due-cards.ts";
import { recordReview } from "./record-review.ts";
import { updateCard } from "./update-card.ts";

const paris = { question: "Capital of France?", answer: "Paris" };
const lima = { question: "Capital of Peru?", answer: "Lima" };
const later = new Date("2026-04-02T08:30:00.000Z");

async function makeCardDueOnALaterDay() {
  const userId = await makeUser();
  const card = await makeCard(userId);
  await recordReview(
    await makeReviewInput({ userId, cardId: card.id }, { rating: "easy" }),
  );
  return { userId, card };
}

async function reviewedWordings(cardId: string): Promise<unknown[]> {
  const { rows } = await pool.query<{ content: unknown }>(
    `SELECT card_versions.content
     FROM reviews
     JOIN card_versions ON card_versions.user_id = reviews.user_id
       AND card_versions.card_id = reviews.card_id
       AND card_versions.version = reviews.card_version
     WHERE reviews.card_id = $1
     ORDER BY reviews.reviewed_at`,
    [cardId],
  );
  return rows.map(({ content }) => content);
}

async function savedVersions(cardId: string) {
  const { rows } = await pool.query<{ version: number; content: unknown }>(
    `SELECT version, content FROM card_versions
     WHERE card_id = $1 ORDER BY version`,
    [cardId],
  );
  return rows;
}

it("shows the new wording everywhere, on that card only", async () => {
  const userId = await makeUser();
  const { id: cardId, topicId } = await makeCard(userId);
  const other = await makeCard(userId, { topicId, question: "Other?" });

  const result = await updateCard({
    userId,
    cardId,
    content: lima,
    startAgain: false,
    now: noon,
  });

  expect(result).toEqual({ topicId });
  expect(await getCard({ userId, cardId })).toEqual({
    id: cardId,
    topicId,
    topicName: "Capitals",
    method: "recall",
    content: lima,
  });
  const { cards } = await getTopic({ userId, topicId });
  expect(cards).toHaveLength(2);
  expect(cards).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: cardId, content: lima }),
      other,
    ]),
  );
  expect(await listDueCards({ userId, now: noon })).toContainEqual(
    expect.objectContaining({ cardId, question: lima.question }),
  );
  expect(await checkAnswer({ userId, cardId, response: null })).toEqual({
    attempt: null,
    savedAnswer: lima.answer,
  });
});

it("accepts 5,000 characters, not counting surrounding spaces", async () => {
  const userId = await makeUser();
  const { id: cardId } = await makeCard(userId);
  const longest = { question: "q".repeat(5000), answer: "a".repeat(5000) };

  await updateCard({
    userId,
    cardId,
    content: {
      question: ` ${longest.question}\n`,
      answer: `\t${longest.answer} `,
    },
    startAgain: false,
    now: noon,
  });

  expect((await getCard({ userId, cardId })).content).toEqual(longest);
});

it.each([
  ["a blank question", { ...lima, question: " \n" }],
  ["a blank answer", { ...lima, answer: "" }],
  ["a question over 5,000 characters", { ...lima, question: "q".repeat(5001) }],
  ["an answer over 5,000 characters", { ...lima, answer: "a".repeat(5001) }],
  ["no answer", { question: lima.question }],
  ["no content", null],
])("refuses %s and saves nothing", async (_, content) => {
  const { userId, card } = await makeReviewedCard();
  const before = await savedSchedule(card.id);

  await expect(
    updateCard({
      userId,
      cardId: card.id,
      content,
      startAgain: true,
      now: later,
    }),
  ).rejects.toThrow(ZodError);

  expect(await savedVersions(card.id)).toEqual([
    { version: 1, content: paris },
  ]);
  expect(await savedSchedule(card.id)).toEqual(before);
});

it("keeps the due date and memory unless told to start again", async () => {
  const { userId, card } = await makeCardDueOnALaterDay();
  const before = await savedSchedule(card.id);

  await updateCard({
    userId,
    cardId: card.id,
    content: lima,
    startAgain: false,
    now: later,
  });

  expect(await savedSchedule(card.id)).toEqual({
    ...before,
    revision: expect.any(Number),
  });
});

it("starts again exactly like a new card and keeps past reviews", async () => {
  const { userId, card } = await makeCardDueOnALaterDay();
  const pastReviews = await savedReviews(card.id);
  const fresh = await createCard({
    userId,
    topicId: card.topicId,
    method: "recall",
    content: lima,
    now: later,
  });

  await updateCard({
    userId,
    cardId: card.id,
    content: lima,
    startAgain: true,
    now: later,
  });

  expect(await savedSchedule(card.id)).toEqual({
    ...(await savedSchedule(fresh.id)),
    cardId: card.id,
    revision: expect.any(Number),
  });
  expect(await savedReviews(card.id)).toEqual(pastReviews);
});

it.each([
  ["keeping the schedule", false],
  ["starting again", true],
])(
  "after %s, refuses every earlier showing but still answers a resent review",
  async (_, startAgain) => {
    const { userId, card, input, result } = await makeReviewedCard();
    const cardId = card.id;
    const now = result.dueAt;
    const shownBeforeEdit = await makeReviewInput({ userId, cardId }, { now });
    const firstShowing = { ...input, reviewId: randomUUID(), now };
    const reviews = await savedReviews(cardId);

    await updateCard({ userId, cardId, content: lima, startAgain, now });
    const schedule = await savedSchedule(cardId);

    for (const stale of [shownBeforeEdit, firstShowing]) {
      await expect(recordReview(stale)).rejects.toThrow(StaleReviewError);
    }
    expect(await recordReview({ ...input, now })).toEqual(result);
    expect(await savedReviews(cardId)).toEqual(reviews);
    expect(await savedSchedule(cardId)).toEqual(schedule);
  },
);

it("keeps with each review the wording it was answered with", async () => {
  const { userId, card, result } = await makeReviewedCard();
  const cardId = card.id;
  const now = result.dueAt;

  await updateCard({ userId, cardId, content: lima, startAgain: false, now });
  await recordReview(await makeReviewInput({ userId, cardId }, { now }));

  expect(await reviewedWordings(cardId)).toEqual([paris, lima]);
});

it("saves every one of several simultaneous edits", async () => {
  const userId = await makeUser();
  const { id: cardId } = await makeCard(userId);
  const wordings = ["one", "two", "three", "four", "five"].map((answer) => ({
    question: "Which edit won?",
    answer,
  }));

  await Promise.all(
    wordings.map((content) =>
      updateCard({ userId, cardId, content, startAgain: false, now: noon }),
    ),
  );

  const versions = await savedVersions(cardId);
  expect(versions.map(({ version }) => version)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(versions.map(({ content }) => content)).toEqual(
    expect.arrayContaining([paris, ...wordings]),
  );
  expect(wordings).toContainEqual((await getCard({ userId, cardId })).content);
});

it("never pairs a rating with wording saved at the same moment", async () => {
  const userId = await makeUser();
  const cards = await Promise.all(
    Array.from({ length: 10 }, () => makeCard(userId)),
  );

  await Promise.all(
    cards.map(async ({ id: cardId }) => {
      const input = await makeReviewInput({ userId, cardId });
      const [rating, edit] = await Promise.allSettled([
        recordReview(input),
        updateCard({
          userId,
          cardId,
          content: lima,
          startAgain: false,
          now: noon,
        }),
      ]);

      expect(edit.status).toBe("fulfilled");
      if (rating.status === "rejected") {
        expect(rating.reason).toBeInstanceOf(StaleReviewError);
      }
      expect(await reviewedWordings(cardId)).toEqual(
        rating.status === "fulfilled" ? [paris] : [],
      );
    }),
  );
});
