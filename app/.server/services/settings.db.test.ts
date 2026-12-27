import { expect, it } from "vitest";
import { makeUser } from "../testing/fixtures.ts";
import { getSettings } from "./get-settings.ts";
import { updateSettings } from "./update-settings.ts";

it("starts at a target recall of 0.9 in UTC", async () => {
  const userId = await makeUser();

  expect(await getSettings({ userId })).toEqual({
    targetRecall: 0.9,
    timeZone: "UTC",
  });
});

it("saves each change, at both ends of the allowed target recall", async () => {
  const userId = await makeUser();
  const lowest = { targetRecall: 0.85, timeZone: "Europe/London" };
  const highest = { targetRecall: 0.97, timeZone: "America/New_York" };

  expect(await updateSettings({ userId, settings: lowest })).toEqual(lowest);
  expect(await getSettings({ userId })).toEqual(lowest);
  expect(await updateSettings({ userId, settings: highest })).toEqual(highest);
  expect(await getSettings({ userId })).toEqual(highest);
});

it.each([
  ["a target recall below 0.85", 0.849, "Europe/London"],
  ["a target recall above 0.97", 0.971, "Europe/London"],
  ["a target recall that is not a number", Number.NaN, "Europe/London"],
  ["a time zone that does not exist", 0.95, "Mars/Olympus_Mons"],
  ["a blank time zone", 0.95, ""],
  ["an offset instead of a time zone", 0.95, "+02:00"],
])(
  "refuses %s and keeps the old settings",
  async (_, targetRecall, timeZone) => {
    const userId = await makeUser();
    const old = { targetRecall: 0.88, timeZone: "Asia/Tokyo" };
    await updateSettings({ userId, settings: old });

    await expect(
      updateSettings({ userId, settings: { targetRecall, timeZone } }),
    ).rejects.toThrow();

    expect(await getSettings({ userId })).toEqual(old);
  },
);
