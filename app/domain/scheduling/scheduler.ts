import { z } from "zod";

export const ratings = ["again", "hard", "good", "easy"] as const;
export type Rating = (typeof ratings)[number];

export const targetRecalls = [
  0.85, 0.86, 0.87, 0.88, 0.89, 0.9, 0.91, 0.92, 0.93, 0.94, 0.95, 0.96, 0.97,
];
export const defaultTargetRecall = 0.9;

export const schedulerSettingsSchema = z.object({
  targetRecall: z.number().min(0.85).max(0.97),
});
export type SchedulerSettings = z.infer<typeof schedulerSettingsSchema>;

export type CardSchedule = {
  dueAt: Date;
  duePrecision: "time" | "day";
  state: unknown;
};

export type ReviewLog = {
  algorithm: string;
  library: string;
  targetRecall: number;
  rating: Rating;
  reviewedAt: string;
  dueAt: string;
  duePrecision: CardSchedule["duePrecision"];
  before: unknown;
  after: unknown;
};

export type Scheduler = {
  newCard(input: { now: Date }): CardSchedule;
  review(input: {
    schedule: CardSchedule;
    rating: Rating;
    now: Date;
    settings: SchedulerSettings;
  }): { schedule: CardSchedule; log: ReviewLog };
};
