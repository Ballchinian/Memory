import { expect, test } from "vitest";
import { nextDueLabel } from "./next-due-label.ts";

const at = (instant: string) => new Date(instant);

test.each([
  {
    name: "a time later today, on the person's own clock",
    timeZone: "Europe/London",
    now: "2026-06-15T12:00:00Z",
    dueAt: "2026-06-15T13:35:00Z",
    label: "today at 14:35",
  },
  {
    name: "a time minutes away but after midnight",
    timeZone: "Europe/London",
    now: "2026-01-01T23:58:00Z",
    dueAt: "2026-01-02T00:05:00Z",
    label: "tomorrow at 00:05",
  },
  {
    name: "a time at midnight exactly",
    timeZone: "Europe/London",
    now: "2026-01-01T12:00:00Z",
    dueAt: "2026-01-02T00:00:00Z",
    label: "tomorrow at 00:00",
  },
  {
    name: "a time that is tomorrow only where the person lives",
    timeZone: "Asia/Tokyo",
    now: "2026-03-10T12:00:00Z",
    dueAt: "2026-03-10T23:30:00Z",
    label: "tomorrow at 08:30",
  },
  {
    name: "a time that is tomorrow in UTC but today for the person",
    timeZone: "America/New_York",
    now: "2026-01-01T23:00:00Z",
    dueAt: "2026-01-02T01:15:00Z",
    label: "today at 20:15",
  },
  {
    name: "a time over 24 hours away in a 25 hour day",
    timeZone: "Europe/London",
    now: "2026-10-24T23:10:00Z",
    dueAt: "2026-10-25T23:45:00Z",
    label: "today at 23:45",
  },
])("names $name", ({ timeZone, now, dueAt, label }) => {
  expect(
    nextDueLabel({
      dueAt: at(dueAt),
      duePrecision: "time",
      now: at(now),
      timeZone,
    }),
  ).toBe(label);
});

test.each([
  {
    name: "tomorrow, though it is over 24 hours away",
    timeZone: "Europe/London",
    now: "2025-12-31T00:10:00Z",
    dueAt: "2026-01-01T23:50:00Z",
    label: "tomorrow",
  },
  {
    name: "a later day by its full date",
    timeZone: "Europe/London",
    now: "2025-12-30T12:00:00Z",
    dueAt: "2026-01-02T12:00:00Z",
    label: "on Friday 2 January 2026",
  },
  {
    name: "the date where the person lives",
    timeZone: "Pacific/Kiritimati",
    now: "2025-12-30T12:00:00Z",
    dueAt: "2026-01-01T23:00:00Z",
    label: "on Friday 2 January 2026",
  },
  {
    name: "the day after a 23 hour day by its date",
    timeZone: "Europe/London",
    now: "2026-03-28T23:30:00Z",
    dueAt: "2026-03-29T23:15:00Z",
    label: "on Monday 30 March 2026",
  },
])("names $name", ({ timeZone, now, dueAt, label }) => {
  expect(
    nextDueLabel({
      dueAt: at(dueAt),
      duePrecision: "day",
      now: at(now),
      timeZone,
    }),
  ).toBe(label);
});

test("shows no time for a card due on a day, even today", () => {
  const label = nextDueLabel({
    dueAt: at("2026-06-15T13:35:00Z"),
    duePrecision: "day",
    now: at("2026-06-15T12:00:00Z"),
    timeZone: "Europe/London",
  });
  expect(label).not.toMatch(/\d:\d/);
});
