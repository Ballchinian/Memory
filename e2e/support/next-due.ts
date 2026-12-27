const minute = 60_000;
const day = 24 * 60 * minute;

/**
 * The first moment a "Saved." status promises the card back. Only for people
 * whose clock matches UTC on the dates involved.
 */
export function promisedTime(status: string, now: Date): Date {
  const [, promise = ""] =
    /^Saved\. That card is next due (.+)\.$/.exec(status.trim()) ?? [];
  const today = new Date(now).setUTCHours(0, 0, 0, 0);
  const [, name, hours = "0", minutes = "0"] =
    /^(today|tomorrow)(?: at (\d{2}):(\d{2}))?$/.exec(promise) ?? [];
  if (name) {
    const start = name === "today" ? today : today + day;
    return new Date(start + (Number(hours) * 60 + Number(minutes)) * minute);
  }
  const [, date] = /^on \w+day (\d{1,2} \w+ \d{4})$/.exec(promise) ?? [];
  const time = new Date(`${date} UTC`);
  if (Number.isNaN(time.getTime())) {
    throw new Error(`No due date in the status "${status}"`);
  }
  return time;
}

export function minutesAfter(time: Date, minutes: number): Date {
  return new Date(time.getTime() + minutes * minute);
}
