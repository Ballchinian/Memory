import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { testEnv } from "../../test-env.ts";

const realTime = new Date("2026-06-15T08:00:00.000Z");

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"], now: realTime });
  for (const [name, value] of Object.entries(testEnv)) vi.stubEnv(name, value);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function timeOf(headers: Record<string, string>, testClock?: string) {
  vi.stubEnv("TEST_CLOCK", testClock);
  const { currentTime } = await import("./clock.ts");
  return currentTime(new Request("http://localhost:5173/today", { headers }));
}

test.each(["2026-03-10T12:00:00.000Z", "2026-03-10T14:00:00+02:00"])(
  "a request can set its own time to %s when the test clock is on",
  async (time) => {
    expect(await timeOf({ "x-test-now": time }, "on")).toEqual(
      new Date("2026-03-10T12:00:00.000Z"),
    );
  },
);

test("a request without a time gets the real time when the test clock is on", async () => {
  expect(await timeOf({}, "on")).toEqual(realTime);
});

test("a request can't set its own time without the test clock", async () => {
  const headers = { "x-test-now": "2026-03-10T12:00:00.000Z" };
  expect(await timeOf(headers)).toEqual(realTime);
});
