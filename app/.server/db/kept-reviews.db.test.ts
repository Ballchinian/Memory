import { expect, it } from "vitest";
import { updateSettings } from "../services/update-settings.ts";
import {
  makeReviewedCard,
  savedReviews,
  savedSchedule,
} from "../testing/fixtures.ts";
import { pool } from "./client.ts";

it.each([
  "rating = 'easy'",
  `response = '{"text":"London"}'`,
  "reviewed_at = reviewed_at - interval '1 day'",
  "duration_ms = duration_ms + 1",
  "log = '{}'",
])("a saved review can't be edited with SET %s", async (change) => {
  const { card, input } = await makeReviewedCard();
  const before = await savedReviews(card.id);

  await expect(
    pool.query(`UPDATE reviews SET ${change} WHERE id = $1`, [input.reviewId]),
  ).rejects.toThrow();

  expect(await savedReviews(card.id)).toEqual(before);
});

it.each(["reviews", "cards", "topics"] as const)(
  "a review can't be lost by deleting from %s",
  async (table) => {
    const { card, input } = await makeReviewedCard();
    const before = await savedReviews(card.id);
    const ids = {
      reviews: input.reviewId,
      cards: card.id,
      topics: card.topicId,
    };

    await expect(
      pool.query(`DELETE FROM ${table} WHERE id = $1`, [ids[table]]),
    ).rejects.toThrow();

    expect(await savedReviews(card.id)).toEqual(before);
  },
);

it("reviews can't be deleted all at once with TRUNCATE", async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await expect(client.query("TRUNCATE reviews")).rejects.toThrow();
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
});

it("deleting a user deletes all of theirs and nothing of anyone else's", async () => {
  const leaving = await makeReviewedCard();
  const staying = await makeReviewedCard();
  const stayingReviews = await savedReviews(staying.card.id);
  const stayingSchedule = await savedSchedule(staying.card.id);
  await updateSettings({
    userId: leaving.userId,
    settings: { targetRecall: 0.95, timeZone: "Europe/London" },
  });

  await pool.query('DELETE FROM "user" WHERE id = $1', [leaving.userId]);

  const { rows } = await pool.query(
    `SELECT user_id FROM user_settings WHERE user_id = $1
     UNION ALL SELECT user_id FROM topics WHERE user_id = $1
     UNION ALL SELECT user_id FROM cards WHERE user_id = $1
     UNION ALL SELECT user_id FROM card_schedules WHERE user_id = $1
     UNION ALL SELECT user_id FROM reviews WHERE user_id = $1`,
    [leaving.userId],
  );
  expect(rows).toEqual([]);
  expect(await savedReviews(staying.card.id)).toEqual(stayingReviews);
  expect(await savedSchedule(staying.card.id)).toEqual(stayingSchedule);
});
