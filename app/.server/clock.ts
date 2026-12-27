import { z } from "zod";
import { env } from "./env.ts";

const sentTime = z.iso.datetime({ offset: true });

export function currentTime(request?: Request): Date {
  const testTime =
    env.TEST_CLOCK === "on" ? request?.headers.get("x-test-now") : null;
  return testTime ? new Date(sentTime.parse(testTime)) : new Date();
}
