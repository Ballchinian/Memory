import { afterEach, describe, expect, it, vi } from "vitest";
import {
  askForCode,
  canSignIn,
  newPassword,
  post,
  resetting,
  signingUp,
  signUp,
  usersWithEmail,
} from "./testing/auth-client.ts";
import { only } from "./testing/fixtures.ts";
import { codesSentTo } from "./testing/mailbox.ts";

vi.setConfig({ testTimeout: 30_000 });

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;

afterEach(() => {
  vi.useRealTimers();
});

function setClock(start: Date, later: number) {
  vi.useFakeTimers({ toFake: ["Date"], now: start.getTime() + later });
}

async function signUpTime(email: string): Promise<Date> {
  return only(await usersWithEmail(email)).createdAt;
}

describe.each([signingUp, resetting])("a code for $name", (flow) => {
  it("works for 10 minutes and no longer", async () => {
    const { email } = (await signUp()).person;
    const start = await signUpTime(email);
    const inTime = newPassword();
    const tooLate = newPassword();

    setClock(start, 0);
    const first = await askForCode(flow, email);
    setClock(start, 10 * minute - second);
    await flow.finish({ email, code: first.code, password: inTime });
    expect(await canSignIn(email, inTime)).toBe(true);

    const next = await askForCode(flow, email);
    setClock(start, 20 * minute);
    const late = await flow.finish({
      email,
      code: next.code,
      password: tooLate,
    });
    expect(late.ok).toBe(false);
    expect(await canSignIn(email, tooLate)).toBe(false);
  });
});

describe("the limit of 10 codes in 24 hours", () => {
  it("counts the codes sent in the last 24 hours, not refused asks", async () => {
    const { email } = (await signUp()).person;
    const { email: otherEmail } = (await signUp()).person;
    const start = await signUpTime(email);

    setClock(start, 20 * hour);
    for (let ask = 0; ask < 9; ask += 1) await askForCode(resetting, email);
    await post(resetting.askPath, { email });

    setClock(start, 25 * hour);
    const { code } = await askForCode(resetting, email);
    await post(resetting.askPath, { email });
    await askForCode(resetting, otherEmail);

    expect(await codesSentTo(email)).toHaveLength(11);
    const password = newPassword();
    await resetting.finish({ email, code, password });
    expect(await canSignIn(email, password)).toBe(true);
  });
});
