import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { pool } from "../db/client.ts";
import {
  makeCard,
  makeReviewedCard,
  makeReviewInput,
  makeUser,
  noon,
  only,
  type ReviewInput,
  savedReviews,
  savedSchedule,
} from "../testing/fixtures.ts";
import { StaleReviewError } from "./errors.ts";
import { listDueCards } from "./list-due-cards.ts";
import { recordReview } from "./record-review.ts";
import { updateSettings } from "./update-settings.ts";

async function makeUnsavedReview(changes: Partial<ReviewInput> = {}) {
  const userId = await makeUser();
  const { id: cardId } = await makeCard(userId);
  return makeReviewInput({ userId, cardId }, changes);
}

async function expectRefusedAndUnsaved(input: ReviewInput) {
  const before = await savedSchedule(input.cardId);
  await expect(recordReview(input)).rejects.toThrow();
  expect(await savedReviews(input.cardId)).toEqual([]);
  expect(await savedSchedule(input.cardId)).toEqual(before);
}

async function whileRefusingWrites(
  table: "reviews" | "card_schedules",
  cardId: string,
  run: () => Promise<void>,
) {
  const name = `refuse_${randomUUID().replaceAll("-", "")}`;
  await pool.query(
    `CREATE FUNCTION ${name}() RETURNS trigger LANGUAGE plpgsql
     AS $$ BEGIN RAISE EXCEPTION 'write refused'; END $$`,
  );
  try {
    await pool.query(
      `CREATE TRIGGER ${name} BEFORE INSERT OR UPDATE ON ${table}
       FOR EACH ROW WHEN (NEW.card_id = '${cardId}')
       EXECUTE FUNCTION ${name}()`,
    );
    await run();
  } finally {
    await pool.query(`DROP FUNCTION ${name}() CASCADE`);
  }
}

it("stores who, what, when, how long and the scheduler's log", async () => {
  const input = await makeUnsavedReview({
    response: { text: "  Paris,  France \n" },
    rating: "hard",
  });

  await recordReview(input);

  expect(only(await savedReviews(input.cardId))).toEqual({
    id: input.reviewId,
    userId: input.userId,
    cardId: input.cardId,
    cardVersion: 1,
    reviewedAt: noon,
    response: { text: "Paris,  France" },
    rating: "hard",
    durationMs: 4200,
    log: expect.objectContaining({
      library: expect.stringMatching(/\d+\.\d+\.\d+/),
      rating: "hard",
      reviewedAt: noon.toISOString(),
    }),
  });
});

it("moves only the reviewed card out of the due list until it is due", async () => {
  const input = await makeUnsavedReview();
  const { userId, cardId } = input;
  const other = await makeCard(userId);

  const { dueAt } = await recordReview(input);

  expect(await listDueCards({ userId, now: noon })).toEqual([
    expect.objectContaining({ cardId: other.id }),
  ]);
  const next = await makeReviewInput({ userId, cardId }, { now: dueAt });
  await recordReview(next);
  expect(await savedReviews(cardId)).toHaveLength(2);
});

it.each(["reviews", "card_schedules"] as const)(
  "saves neither the review nor the schedule when writing to %s fails",
  async (table) => {
    const input = await makeUnsavedReview();

    await whileRefusingWrites(table, input.cardId, () =>
      expectRefusedAndUnsaved(input),
    );

    const { dueAt } = await recordReview(input);
    expect(await savedReviews(input.cardId)).toHaveLength(1);
    expect((await savedSchedule(input.cardId)).dueAt).toEqual(dueAt);
  },
);

it("uses the target recall the user has at the time of the review", async () => {
  const dueAtFor = async (targetRecall: number) => {
    const input = await makeUnsavedReview({ rating: "easy" });
    await updateSettings({
      userId: input.userId,
      settings: { targetRecall, timeZone: "UTC" },
    });
    return (await recordReview(input)).dueAt.getTime();
  };

  const [relaxed, standard, strict] = [
    await dueAtFor(0.85),
    await dueAtFor(0.9),
    await dueAtFor(0.97),
  ];

  expect(relaxed).toBeGreaterThan(standard);
  expect(standard).toBeGreaterThan(strict);
});

it("records a review sent several times at the same moment once", async () => {
  const input = await makeUnsavedReview();

  const results = await Promise.all(
    Array.from({ length: 5 }, () => recordReview(input)),
  );

  const { dueAt, duePrecision } = await savedSchedule(input.cardId);
  expect(results).toEqual(Array(5).fill({ dueAt, duePrecision }));
  expect(await savedReviews(input.cardId)).toHaveLength(1);
});

it("gives a resent review its first due date, even after a later review", async () => {
  const { userId, card, input, result } = await makeReviewedCard();
  await recordReview(
    await makeReviewInput(
      { userId, cardId: card.id },
      { now: result.dueAt, rating: "easy" },
    ),
  );
  const latest = await savedSchedule(card.id);

  const resent = await recordReview({ ...input, now: result.dueAt });

  expect(resent).toEqual(result);
  expect(await savedSchedule(card.id)).toEqual(latest);
  expect(await savedReviews(card.id)).toHaveLength(2);
});

it("counts one of several different reviews of the same showing", async () => {
  const input = await makeUnsavedReview();
  const ratings = ["again", "hard", "good", "easy"] as const;

  const outcomes = await Promise.allSettled(
    ratings.map((rating) =>
      recordReview({ ...input, reviewId: randomUUID(), rating }),
    ),
  );

  const saved = outcomes.filter((outcome) => outcome.status === "fulfilled");
  const failed = outcomes.filter((outcome) => outcome.status === "rejected");
  expect(failed.map((outcome) => outcome.reason)).toEqual([
    expect.any(StaleReviewError),
    expect.any(StaleReviewError),
    expect.any(StaleReviewError),
  ]);
  expect(await savedReviews(input.cardId)).toHaveLength(1);
  expect(await savedSchedule(input.cardId)).toMatchObject(only(saved).value);
});

it("records I don't know as again, with no typed answer", async () => {
  const input = await makeUnsavedReview({ response: null, rating: "again" });

  await recordReview(input);

  expect(only(await savedReviews(input.cardId))).toMatchObject({
    response: null,
    rating: "again",
  });
});

it.each(["hard", "good", "easy"] as const)(
  "refuses I don't know rated %s and saves nothing",
  async (rating) => {
    await expectRefusedAndUnsaved(
      await makeUnsavedReview({ response: null, rating }),
    );
  },
);

it.each([
  ["empty", ""],
  ["only spaces", " \t\n "],
])("refuses a typed answer that is %s and saves nothing", async (_, text) => {
  await expectRefusedAndUnsaved(
    await makeUnsavedReview({ response: { text }, rating: "again" }),
  );
});

it("refuses a duration below zero and accepts zero", async () => {
  const input = await makeUnsavedReview({ durationMs: -1 });
  await expectRefusedAndUnsaved(input);

  await recordReview({ ...input, durationMs: 0 });

  expect(only(await savedReviews(input.cardId)).durationMs).toBe(0);
});
