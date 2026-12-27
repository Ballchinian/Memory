import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../db/client.ts";
import { cardSchedules, reviews, user } from "../db/schema/index.ts";
import { createCard } from "../services/create-card.ts";
import { createTopic } from "../services/create-topic.ts";
import { listDueCards } from "../services/list-due-cards.ts";
import { recordReview } from "../services/record-review.ts";

export const noon = new Date("2026-03-10T12:00:00.000Z");

export type ReviewInput = Parameters<typeof recordReview>[0];

export function only<T>(rows: T[]): T {
  const [row, ...others] = rows;
  if (row === undefined || others.length > 0) {
    throw new Error(`Expected exactly one row, found ${rows.length}`);
  }
  return row;
}

export async function makeUser(): Promise<string> {
  const rows = await db
    .insert(user)
    .values({ name: "Test Person", email: `${randomUUID()}@example.com` })
    .returning({ id: user.id });
  return only(rows).id;
}

export async function makeCard(
  userId: string,
  { topicId, question = "Capital of France?" }: CardOptions = {},
) {
  return createCard({
    userId,
    topicId: topicId ?? (await createTopic({ userId, name: "Capitals" })).id,
    method: "recall",
    content: { question, answer: "Paris" },
    now: noon,
  });
}

type CardOptions = { topicId?: string; question?: string };

export async function makeReviewInput(
  { userId, cardId }: { userId: string; cardId: string },
  changes: Partial<ReviewInput> = {},
): Promise<ReviewInput> {
  const now = changes.now ?? noon;
  const due = await listDueCards({ userId, now });
  return {
    reviewId: randomUUID(),
    userId,
    cardId,
    revision: only(due.filter((card) => card.cardId === cardId)).revision,
    response: { text: "Paris" },
    rating: "good",
    durationMs: 4200,
    now,
    ...changes,
  };
}

export async function makeReviewedCard() {
  const userId = await makeUser();
  const card = await makeCard(userId);
  const input = await makeReviewInput({ userId, cardId: card.id });
  const result = await recordReview(input);
  return { userId, card, input, result };
}

export function savedReviews(cardId: string) {
  return db.select().from(reviews).where(eq(reviews.cardId, cardId));
}

export async function savedSchedule(cardId: string) {
  const rows = await db
    .select()
    .from(cardSchedules)
    .where(eq(cardSchedules.cardId, cardId));
  return only(rows);
}
