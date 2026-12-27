import type { CardSchedule } from "~/domain/scheduling/scheduler";

export type NextDue = Pick<CardSchedule, "dueAt" | "duePrecision"> & {
  now: Date;
  timeZone: string;
};

export function nextDueLabel(nextDue: NextDue): string {
  const { dueAt, duePrecision, timeZone } = nextDue;
  if (duePrecision === "day") return dayLabel(nextDue);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(dueAt);
  return `${dayLabel(nextDue)} at ${time}`;
}

function dayLabel({ dueAt, now, timeZone }: NextDue): string {
  const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).format(date);
  const dayNumber = (date: Date) => {
    const [day, month, year] = format(date, {}).split("/").map(Number);
    return Date.UTC(year ?? 0, (month ?? 1) - 1, day) / 86_400_000;
  };

  const daysAway = dayNumber(dueAt) - dayNumber(now);
  if (daysAway <= 0) return "today";
  if (daysAway === 1) return "tomorrow";
  const date = format(dueAt, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return `on ${format(dueAt, { weekday: "long" })} ${date}`;
}
