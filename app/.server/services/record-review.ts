import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  type PracticeMethodId,
  practiceMethods,
} from "../../domain/practice/methods.ts";
import { fsrsScheduler } from "../../domain/scheduling/fsrs-adapter.ts";
import type {
  CardSchedule,
  Rating,
} from "../../domain/scheduling/scheduler.ts";
import { db } from "../db/client.ts";
import { cardSchedules, cards, reviews } from "../db/schema/index.ts";
import { NotFoundError, StaleReviewError } from "./errors.ts";
import { getSettings } from "./get-settings.ts";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Owner = { userId: string; cardId: string };
type NextDue = Pick<CardSchedule, "dueAt" | "duePrecision">;

export type ReviewInput = Owner & {
  reviewId: string;
  revision: number;
  response: unknown;
  rating: Rating;
  durationMs: number;
  now: Date;
};

const durationSchema = z.int32().nonnegative();

export async function recordReview(input: ReviewInput): Promise<NextDue> {
  const { userId, cardId, reviewId, rating, now } = input;
  const durationMs = durationSchema.parse(input.durationMs);
  const settings = await getSettings({ userId });

  return db.transaction(async (tx) => {
    const { method, schedule } = await lockCard(tx, { userId, cardId });

    const recorded = await findRecorded(tx, { userId, cardId, reviewId });
    if (recorded) return recorded;
    if (schedule.revision !== input.revision) {
      throw new StaleReviewError("This card was reviewed after it was shown");
    }

    const response = readResponse({ method, response: input.response, rating });
    const next = fsrsScheduler.review({ schedule, rating, now, settings });
    await tx.insert(reviews).values({
      id: reviewId,
      userId,
      cardId,
      reviewedAt: now,
      response,
      rating,
      durationMs,
      log: next.log,
    });
    await tx
      .update(cardSchedules)
      .set({ ...next.schedule, revision: schedule.revision + 1 })
      .where(ownedSchedule({ userId, cardId }));
    return {
      dueAt: next.schedule.dueAt,
      duePrecision: next.schedule.duePrecision,
    };
  });
}

function ownedSchedule({ userId, cardId }: Owner) {
  return and(
    eq(cardSchedules.cardId, cardId),
    eq(cardSchedules.userId, userId),
  );
}

async function lockCard(tx: Transaction, owner: Owner) {
  const [found] = await tx
    .select({ method: cards.method, schedule: cardSchedules })
    .from(cardSchedules)
    .innerJoin(cards, eq(cards.id, cardSchedules.cardId))
    .where(ownedSchedule(owner))
    .for("update", { of: cardSchedules });
  if (!found) throw new NotFoundError("There is no such card");
  return found;
}

async function findRecorded(
  tx: Transaction,
  { userId, cardId, reviewId }: Owner & { reviewId: string },
): Promise<NextDue | undefined> {
  const [review] = await tx
    .select({ log: reviews.log })
    .from(reviews)
    .where(
      and(
        eq(reviews.id, reviewId),
        eq(reviews.userId, userId),
        eq(reviews.cardId, cardId),
      ),
    );
  return (
    review && {
      dueAt: new Date(review.log.dueAt),
      duePrecision: review.log.duePrecision,
    }
  );
}

function readResponse(input: {
  method: PracticeMethodId;
  response: unknown;
  rating: Rating;
}) {
  if (input.response !== null) {
    return practiceMethods[input.method].response.parse(input.response);
  }
  if (input.rating !== "again") {
    throw new Error("A review without an answer has to be rated again");
  }
  return null;
}
