import { expect, it } from "vitest";
import { newEmail } from "../testing/auth-client.ts";
import { dayBefore, takeCodeAllowance } from "./code-allowance.ts";

const now = new Date("2099-01-01T12:00:00.000Z");

it("allows 10 of 15 codes asked for at the same time", async () => {
  const email = newEmail();

  const allowed = await Promise.all(
    Array.from({ length: 15 }, () => takeCodeAllowance({ email, now })),
  );

  expect(allowed.filter(Boolean)).toHaveLength(10);
});

it("no longer counts a code sent 24 hours ago", async () => {
  const email = newEmail();

  for (let sent = 0; sent < 10; sent += 1) {
    await takeCodeAllowance({ email, now: dayBefore(now) });
  }

  expect(await takeCodeAllowance({ email, now })).toBe(true);
});
