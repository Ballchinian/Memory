import { afterEach, describe, expect, test, vi } from "vitest";
import { fsrsScheduler } from "./fsrs-adapter.ts";
import type { CardSchedule, Rating } from "./scheduler.ts";

const minute = 60_000;
const day = 24 * 60 * minute;
const longestGap = 365 * day;
const start = new Date("2026-03-02T09:30:00.000Z");
const ratings: Rating[] = ["again", "hard", "good", "easy"];
const targets = Array.from({ length: 13 }, (_, step) => (85 + step) / 100);

const histories: { name: string; history: Rating[] }[] = [
  { name: "a new card", history: [] },
  { name: "one wrong answer", history: ["again"] },
  { name: "one hard answer", history: ["hard"] },
  { name: "one easy answer", history: ["easy"] },
  { name: "three right answers", history: ["good", "good", "good"] },
  { name: "a lapse", history: ["good", "good", "good", "good", "again"] },
  { name: "mixed answers", history: ["easy", "hard", "again", "good"] },
  { name: "repeated wrong answers", history: Array<Rating>(6).fill("again") },
  {
    name: "a long run of right answers",
    history: Array<Rating>(15).fill("good"),
  },
];

function review(
  schedule: CardSchedule,
  rating: Rating,
  now = schedule.dueAt,
  targetRecall = 0.9,
) {
  const settings = { targetRecall };
  return fsrsScheduler.review({ schedule, rating, now, settings });
}

function gapAfter(...args: Parameters<typeof review>) {
  const [schedule, , now = schedule.dueAt] = args;
  return review(...args).schedule.dueAt.getTime() - now.getTime();
}

function replay(history: Rating[]) {
  return history.reduce(
    (schedule, rating) => review(schedule, rating).schedule,
    fsrsScheduler.newCard({ now: start }),
  );
}

function gapsFromRightAnswers(first: CardSchedule, targetRecall: number) {
  let schedule = first;
  return Array.from({ length: 60 }, () => {
    const answeredAt = schedule.dueAt;
    schedule = review(schedule, "good", answeredAt, targetRecall).schedule;
    return schedule.dueAt.getTime() - answeredAt.getTime();
  });
}

function reviewTimes({ dueAt }: CardSchedule) {
  return [0, 10 * minute, 45 * day, 4000 * day].map(
    (delay) => new Date(dueAt.getTime() + delay),
  );
}

function throughJson(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

function damagedCopies(state: unknown): unknown[] {
  const saved = throughJson(state);
  const copies: unknown[] = [null, "damaged", 42, [], {}];
  if (typeof saved !== "object" || saved === null) return copies;
  const entries = Object.entries(saved);
  for (const [damagedKey] of entries) {
    copies.push(
      Object.fromEntries(entries.filter(([key]) => key !== damagedKey)),
      { ...saved, [damagedKey]: { damaged: true } },
    );
  }
  return copies;
}

afterEach(() => {
  vi.useRealTimers();
});

test("a new card is due straight away, to the exact time", () => {
  expect(fsrsScheduler.newCard({ now: start })).toMatchObject({
    dueAt: start,
    duePrecision: "time",
  });
});

test.each(targets)(
  "right answers on a new card at %d recall make every gap longer",
  (targetRecall) => {
    const newCard = fsrsScheduler.newCard({ now: start });
    const gaps = gapsFromRightAnswers(newCard, targetRecall);
    const growing = gaps.slice(0, gaps.indexOf(longestGap) + 1);
    expect(growing.length).toBeGreaterThan(1);
    expect(new Set(growing).size).toBe(growing.length);
    expect(growing).toEqual(growing.toSorted((a, b) => a - b));
  },
);

test("a higher target recall brings a well-known card back sooner", () => {
  const schedule = replay(["good", "good", "good"]);
  const gapAt = (target: number) =>
    gapAfter(schedule, "good", schedule.dueAt, target);
  expect(gapAt(0.97)).toBeLessThan(gapAt(0.9));
  expect(gapAt(0.9)).toBeLessThan(gapAt(0.85));
});

test("the better the card was known, the longer the gap", () => {
  const schedule = replay(["good", "good"]);
  const gaps = ratings.map((rating) => gapAfter(schedule, rating));
  expect(gaps).toEqual(gaps.toSorted((a, b) => a - b));
  expect(new Set(gaps).size).toBe(ratings.length);
});

describe.each(histories)("after $name", ({ history }) => {
  test.each([0.85, 0.9, 0.97])(
    "right answers at %d recall never shrink the gap, and take it to 365 days",
    (targetRecall) => {
      const gaps = gapsFromRightAnswers(replay(history), targetRecall);
      expect(gaps).toEqual(gaps.toSorted((a, b) => a - b));
      expect(gaps.at(-1)).toBe(longestGap);
    },
  );

  test("no rating gives a gap over 365 days, however late the review", () => {
    const schedule = replay(history);
    for (const now of reviewTimes(schedule)) {
      for (const rating of ratings) {
        const gap = gapAfter(schedule, rating, now, 0.85);
        expect(gap).toBeLessThanOrEqual(longestGap);
      }
    }
  });

  test("a wrong answer brings the card back sooner than a right one", () => {
    const schedule = replay(history);
    for (const target of targets) {
      const wrong = gapAfter(schedule, "again", schedule.dueAt, target);
      const right = gapAfter(schedule, "good", schedule.dueAt, target);
      expect(wrong).toBeLessThan(right);
    }
  });

  test.each(ratings)(
    "a higher target recall never gives a longer gap for %s",
    (rating) => {
      const schedule = replay(history);
      for (const now of reviewTimes(schedule)) {
        const gaps = targets.map((target) =>
          gapAfter(schedule, rating, now, target),
        );
        expect(gaps).toEqual(gaps.toSorted((a, b) => b - a));
      }
    },
  );

  test("the due precision is a time only when the gap is under a day", () => {
    const schedule = replay(history);
    for (const now of reviewTimes(schedule)) {
      for (const rating of ratings) {
        const next = review(schedule, rating, now).schedule;
        const gap = next.dueAt.getTime() - now.getTime();
        expect(next.duePrecision).toBe(gap < day ? "time" : "day");
      }
    }
  });

  test("the same inputs give the same result whatever happens between", () => {
    vi.useFakeTimers({ now: start, toFake: ["Date"] });
    const schedule = replay(history);
    for (const rating of ratings) {
      const first = review(schedule, rating);
      vi.setSystemTime(new Date("2031-07-08T21:00:00.000Z"));
      review(schedule, "easy", schedule.dueAt, 0.97);
      expect(review(schedule, rating)).toEqual(first);
    }
  });

  test("the inputs are not modified", () => {
    const schedule = replay(history);
    for (const rating of ratings) {
      const input = {
        schedule,
        rating,
        now: new Date(schedule.dueAt),
        settings: { targetRecall: 0.9 },
      };
      const before = structuredClone(input);
      fsrsScheduler.review(input);
      expect(input).toEqual(before);
    }
  });

  test("a review gives the same result after a trip through JSON", () => {
    const schedule = replay(history);
    const restored = { ...schedule, state: throughJson(schedule.state) };
    for (const rating of ratings) {
      const expected = throughJson(review(schedule, rating));
      expect(throughJson(review(restored, rating))).toEqual(expected);
    }
  });

  test("a damaged saved state is refused", () => {
    const schedule = replay(history);
    for (const state of damagedCopies(schedule.state)) {
      expect(
        () => review({ ...schedule, state }, "good"),
        JSON.stringify(state),
      ).toThrow();
    }
  });
});

test.each([0.85, 0.97])("a target recall of %d is accepted", (target) => {
  const schedule = replay(["good"]);
  expect(review(schedule, "good", start, target).log.targetRecall).toBe(target);
});

test.each([
  0.8499,
  0.9701,
  0,
  1,
  -0.9,
  90,
  Number.NaN,
  Number.POSITIVE_INFINITY,
])("a target recall of %d is refused", (target) => {
  const schedule = replay(["good"]);
  expect(() => review(schedule, "good", start, target)).toThrow();
});

test.each(ratings)("the log of %s records the review in full", (rating) => {
  const schedule = replay(["good", "good"]);
  const now = new Date(schedule.dueAt.getTime() + 3 * day + 1);
  const { schedule: next, log } = review(schedule, rating, now, 0.88);
  expect(log).toMatchObject({
    algorithm: "FSRS-7",
    library: expect.stringContaining("6.0.1"),
    targetRecall: 0.88,
    rating,
    reviewedAt: now.toISOString(),
    dueAt: next.dueAt.toISOString(),
  });
  expect(throughJson(log.before)).toEqual(throughJson(schedule.state));
  expect(throughJson(log.after)).toEqual(throughJson(next.state));
});
