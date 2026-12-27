import { randomInt } from "node:crypto";
import { test as base } from "@playwright/test";
import { type Person, signUpWithoutScreens } from "./people.ts";

type Visitor = {
  /** Sets the server's time for every tab of this test. */
  moveClock: (time: Date) => Promise<void>;
  /** Makes a new person and signs this test's browser in as them. */
  signUp: (options?: { timeZone?: string }) => Promise<Person>;
};

function randomAddress() {
  return `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
}

export const test = base.extend<Visitor>({
  extraHTTPHeaders: async ({ extraHTTPHeaders }, use) => {
    await use({ ...extraHTTPHeaders, "x-forwarded-for": randomAddress() });
  },
  moveClock: async ({ context, extraHTTPHeaders }, use) => {
    await use((time) =>
      context.setExtraHTTPHeaders({
        ...extraHTTPHeaders,
        "x-test-now": time.toISOString(),
      }),
    );
  },
  signUp: async ({ page, baseURL }, use) => {
    if (!baseURL) throw new Error("The tests need a baseURL");
    await use((options) =>
      signUpWithoutScreens(page.request, { origin: baseURL, ...options }),
    );
  },
});
