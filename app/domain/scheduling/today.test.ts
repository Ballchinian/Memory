import { describe, expect, test } from "vitest";
import { endOfToday, isDue } from "./today.ts";

const at = (instant: string) => new Date(instant);

test.each([
  {
    name: "in summer time",
    timeZone: "Europe/London",
    now: "2026-06-15T12:00:00Z",
    end: "2026-06-15T23:00:00Z",
  },
  {
    name: "on the evening before the 23 hour day",
    timeZone: "Europe/London",
    now: "2026-03-28T20:00:00Z",
    end: "2026-03-29T00:00:00Z",
  },
  {
    name: "on the 23 hour day, before the change",
    timeZone: "Europe/London",
    now: "2026-03-29T00:30:00Z",
    end: "2026-03-29T23:00:00Z",
  },
  {
    name: "on the 25 hour day, before the change",
    timeZone: "Europe/London",
    now: "2026-10-24T23:30:00Z",
    end: "2026-10-26T00:00:00Z",
  },
  {
    name: "where the local date is behind UTC",
    timeZone: "America/Los_Angeles",
    now: "2026-06-15T03:00:00Z",
    end: "2026-06-15T07:00:00Z",
  },
  {
    name: "in the last millisecond of a day far ahead of UTC",
    timeZone: "Pacific/Kiritimati",
    now: "2026-06-15T09:59:59.999Z",
    end: "2026-06-15T10:00:00Z",
  },
  {
    name: "at midnight exactly, which begins the new day",
    timeZone: "Pacific/Kiritimati",
    now: "2026-06-15T10:00:00Z",
    end: "2026-06-16T10:00:00Z",
  },
  {
    name: "where the offset is not a whole hour",
    timeZone: "Asia/Kathmandu",
    now: "2026-06-15T12:00:00Z",
    end: "2026-06-15T18:15:00Z",
  },
  {
    name: "before a day whose midnight the clocks skip",
    timeZone: "America/Sao_Paulo",
    now: "2018-11-03T12:00:00Z",
    end: "2018-11-04T03:00:00Z",
  },
  {
    name: "before a day whose midnight happens twice",
    timeZone: "America/Havana",
    now: "2025-11-01T12:00:00Z",
    end: "2025-11-02T04:00:00Z",
  },
])("today ends when tomorrow starts $name", ({ timeZone, now, end }) => {
  expect(endOfToday({ now: at(now), timeZone })).toEqual(at(end));
});

test("a card with an exact time is due from that time and stays due", () => {
  const dueAt = at("2026-06-15T14:30:00Z");
  const dueWhen = (now: string) =>
    isDue({
      schedule: { dueAt, duePrecision: "time" },
      now: at(now),
      timeZone: "Europe/London",
    });
  expect(dueWhen("2026-06-15T14:29:59.999Z")).toBe(false);
  expect(dueWhen("2026-06-15T14:30:00Z")).toBe(true);
  expect(dueWhen("2027-06-15T03:00:00Z")).toBe(true);
});

describe("a card due on a day is due from local midnight and stays due", () => {
  test.each([
    {
      name: "when due late in the local day",
      timeZone: "Europe/London",
      dueAt: "2026-06-15T22:59:59.999Z",
      dayStart: "2026-06-14T23:00:00Z",
    },
    {
      name: "when due exactly at local midnight",
      timeZone: "Europe/London",
      dueAt: "2026-06-15T23:00:00Z",
      dayStart: "2026-06-15T23:00:00Z",
    },
    {
      name: "when the local date is behind UTC",
      timeZone: "America/Los_Angeles",
      dueAt: "2026-06-15T03:00:00Z",
      dayStart: "2026-06-14T07:00:00Z",
    },
    {
      name: "when the local date is ahead of UTC",
      timeZone: "Pacific/Kiritimati",
      dueAt: "2026-06-15T12:00:00Z",
      dayStart: "2026-06-15T10:00:00Z",
    },
    {
      name: "when the clocks go forward that day",
      timeZone: "Europe/London",
      dueAt: "2026-03-29T22:30:00Z",
      dayStart: "2026-03-29T00:00:00Z",
    },
    {
      name: "when the clocks go back that day",
      timeZone: "Europe/London",
      dueAt: "2026-10-25T23:30:00Z",
      dayStart: "2026-10-24T23:00:00Z",
    },
  ])("$name", ({ timeZone, dueAt, dayStart }) => {
    const start = at(dayStart).getTime();
    const dueWhen = (now: number) =>
      isDue({
        schedule: { dueAt: at(dueAt), duePrecision: "day" },
        now: new Date(now),
        timeZone,
      });
    expect(dueWhen(start - 1)).toBe(false);
    expect(dueWhen(start)).toBe(true);
    expect(dueWhen(at("2027-08-01T01:00:00Z").getTime())).toBe(true);
  });
});

describe.each(["Mars/Olympus_Mons", ""])(
  "an unknown time zone is refused: '%s'",
  (timeZone) => {
    const now = at("2026-06-15T12:00:00Z");

    test("when finding the end of today", () => {
      expect(() => endOfToday({ now, timeZone })).toThrow();
    });

    test.each(["time", "day"] as const)(
      "when checking a card with precision %s",
      (duePrecision) => {
        const schedule = { dueAt: now, duePrecision };
        expect(() => isDue({ schedule, now, timeZone })).toThrow();
      },
    );
  },
);
