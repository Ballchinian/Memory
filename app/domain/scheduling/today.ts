import type { CardSchedule } from "./scheduler.ts";

type Moment = { now: Date; timeZone: string };

export function endOfToday({ now, timeZone }: Moment): Date {
  const startOfTomorrow = Temporal.Instant.fromEpochMilliseconds(now.getTime())
    .toZonedDateTimeISO(timeZone)
    .toPlainDate()
    .add({ days: 1 })
    .toZonedDateTime(timeZone);
  return new Date(startOfTomorrow.epochMilliseconds);
}

export function isDue({
  schedule,
  now,
  timeZone,
}: Moment & {
  schedule: Pick<CardSchedule, "dueAt" | "duePrecision">;
}): boolean {
  const tomorrow = endOfToday({ now, timeZone });
  return schedule.duePrecision === "time"
    ? schedule.dueAt <= now
    : schedule.dueAt < tomorrow;
}
