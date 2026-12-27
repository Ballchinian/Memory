import {
  dateChrono,
  defineScheduler,
  FSRSVersion,
  Rating as FsrsRating,
} from "ts-fsrs";
import {
  schedulerDesiredRetentionMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
  schedulerStatsMiddleware,
} from "ts-fsrs/middlewares";
import { FSRS7Model } from "ts-fsrs/models/fsrs-7";
import { z } from "zod";
import {
  type CardSchedule,
  defaultTargetRecall,
  type Scheduler,
  schedulerSettingsSchema,
} from "./scheduler.ts";

const algorithm = "FSRS-7";
const library = `ts-fsrs ${FSRSVersion}`;
const longestGapInDays = 365;
const dayInMilliseconds = 86_400_000;

// Copied from ts-fsrs 6.0.1, so an update to its defaults can't move due dates.
const weights = [
  0.1104, 2.2395, 3.9221, 11.7841, 6.1686, 0.6457, 3.6807, 1.9795, 0, 1.3826,
  0.7024, 0.5999, 0.8146, 0.6398, 1, 1.3207, 0.6707, 3.8668, 0.4416, 0.0934,
  1.8631, 0.6162, 1.0869, 0.1567, 0.0801, 0.2421, 0.9464, 0.1433, 0.7145, 0,
  0.5667, 0.3734, 0.5333, 0.3048,
];

const fsrsRatings = {
  again: FsrsRating.Again,
  hard: FsrsRating.Hard,
  good: FsrsRating.Good,
  easy: FsrsRating.Easy,
} as const;

const count = z.int().nonnegative();
const stateSchema = z.object({
  algorithm: z.literal(algorithm),
  stability: z.number().nonnegative(),
  stabilityFast: z.number().nonnegative(),
  difficulty: z.number().min(0).max(10),
  state: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  scheduleStatus: z.enum(["new", "learning", "review"]),
  learningStep: count,
  reps: count,
  lapses: count,
  lastReviewAt: z.iso.datetime().nullable(),
});

const schedulerDefinition = defineScheduler({
  model: FSRS7Model,
  chrono: dateChrono,
})
  .use(schedulerDesiredRetentionMiddleware)
  .use(schedulerStatsMiddleware)
  .use(schedulerLearningStepsMiddleware)
  .use(schedulerMaximumIntervalMiddleware)
  .use(schedulerMonotonicIntervalMiddleware);

function createFsrs(targetRecall: number) {
  return schedulerDefinition.create({
    config: {
      weights,
      fractionalDays: true,
      desiredRetention: targetRecall,
      enableShortTerm: true,
      learningSteps: ["1m", "10m"],
      relearningSteps: ["10m"],
      allowModelOverride: true,
      maximumInterval: longestGapInDays,
    },
  });
}

type FsrsCard = ReturnType<ReturnType<typeof createFsrs>["newCard"]>;

function toSchedule(card: FsrsCard, now: Date): CardSchedule {
  const gap = card.dueAt.getTime() - now.getTime();
  return {
    dueAt: card.dueAt,
    duePrecision: gap < dayInMilliseconds ? "time" : "day",
    state: stateSchema.parse({
      ...card,
      algorithm,
      lastReviewAt: card.lastReviewAt?.toISOString() ?? null,
    }),
  };
}

function toFsrsCard({ dueAt, state }: CardSchedule): FsrsCard {
  const { algorithm: _, lastReviewAt, ...memory } = stateSchema.parse(state);
  return {
    ...memory,
    dueAt,
    lastReviewAt: lastReviewAt === null ? null : new Date(lastReviewAt),
  };
}

export const fsrsScheduler: Scheduler = {
  newCard({ now }) {
    return toSchedule(createFsrs(defaultTargetRecall).newCard({ now }), now);
  },

  review({ schedule, rating, now, settings }) {
    const { targetRecall } = schedulerSettingsSchema.parse(settings);
    const { card } = createFsrs(targetRecall).review({
      card: toFsrsCard(schedule),
      grade: fsrsRatings[rating],
      now,
    });
    const nextSchedule = toSchedule(card, now);

    return {
      schedule: nextSchedule,
      log: {
        algorithm,
        library,
        targetRecall,
        rating,
        reviewedAt: now.toISOString(),
        dueAt: nextSchedule.dueAt.toISOString(),
        duePrecision: nextSchedule.duePrecision,
        before: schedule.state,
        after: nextSchedule.state,
      },
    };
  },
};
