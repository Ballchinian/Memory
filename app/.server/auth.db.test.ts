import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { db } from "./db/client.ts";
import { user } from "./db/schema/index.ts";
import {
  askForCode,
  canSignIn,
  countRowsContaining,
  newPassword,
  newPerson,
  post,
  readAnswer,
  readSession,
  resetting,
  signingUp,
  signUp,
} from "./testing/auth-client.ts";

vi.setConfig({ testTimeout: 20_000 });

const leakListUrl = "https://api.pwnedpasswords.com/range/";

async function withLeakList<T>(
  answer: (hashStart: string) => Promise<Response>,
  run: () => Promise<T>,
): Promise<T> {
  const originalFetch = globalThis.fetch;
  const replacement: typeof fetch = (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    return url.startsWith(leakListUrl)
      ? answer(url.slice(leakListUrl.length))
      : originalFetch(input, init);
  };
  vi.stubGlobal("fetch", replacement);
  try {
    return await run();
  } finally {
    vi.stubGlobal("fetch", originalFetch);
  }
}

function listing(password: string) {
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
  const someoneElses = `${"0".repeat(35)}:7`;
  return async (hashStart: string) =>
    new Response(
      hashStart === hash.slice(0, 5)
        ? `${someoneElses}\r\n${hash.slice(5)}:3`
        : someoneElses,
    );
}

it("fails the same way for a wrong password and an unknown email", async () => {
  const { person } = await signUp();
  const password = newPassword();

  const wrongPassword = await post("/sign-in/email", {
    email: person.email,
    password,
  });
  const unknownEmail = await post("/sign-in/email", {
    email: newPerson().email,
    password,
  });

  expect(wrongPassword.ok).toBe(false);
  expect(await readSession(wrongPassword)).toBeNull();
  expect(await readSession(unknownEmail)).toBeNull();
  expect(await readAnswer(unknownEmail)).toEqual(
    await readAnswer(wrongPassword),
  );
});

it("deleting a user ends their session and their sign-in", async () => {
  const { person, response } = await signUp();
  expect(await readSession(response)).not.toBeNull();

  await db.delete(user).where(eq(user.email, person.email));

  expect(await readSession(response)).toBeNull();
  expect(await canSignIn(person.email, person.password)).toBe(false);
});

it("never stores a password as typed", async () => {
  const { person } = await signUp();
  expect(await countRowsContaining(person.email)).toBeGreaterThan(0);
  expect(await countRowsContaining(person.password)).toBe(0);

  const { code } = await askForCode(resetting, person.email);
  const password = newPassword();
  const reset = await resetting.finish({ email: person.email, code, password });

  expect(reset.ok).toBe(true);
  expect(await countRowsContaining(password)).toBe(0);
});

describe.each([
  { flow: signingUp, findEmail: async () => newPerson().email },
  { flow: resetting, findEmail: async () => (await signUp()).person.email },
])("a password chosen while $flow.name", ({ flow, findEmail }) => {
  it("needs 12 characters, and refusals don't use up the code", async () => {
    const email = await findEmail();
    const { code } = await askForCode(flow, email);
    const tooShort = "kf83hd0qmz6";
    const longEnough = "kf83hd0qmz61";

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const refused = await flow.finish({ email, code, password: tooShort });
      expect(refused.ok).toBe(false);
    }
    expect(await canSignIn(email, tooShort)).toBe(false);

    const accepted = await flow.finish({ email, code, password: longEnough });
    expect(accepted.ok).toBe(true);
    expect(await canSignIn(email, longEnough)).toBe(true);
  });

  it("can't be a leaked one, and the code then works with another", async () => {
    const email = await findEmail();
    const { code } = await askForCode(flow, email);
    const leaked = newPassword();
    const safe = newPassword();

    await withLeakList(listing(leaked), async () => {
      const refused = await flow.finish({ email, code, password: leaked });
      expect(refused.ok).toBe(false);
      expect(await canSignIn(email, leaked)).toBe(false);

      const accepted = await flow.finish({ email, code, password: safe });
      expect(accepted.ok).toBe(true);
    });
    expect(await canSignIn(email, safe)).toBe(true);
  });

  it("is accepted when the leaked list can't be reached", async () => {
    const email = await findEmail();
    const { code } = await askForCode(flow, email);
    const password = newPassword();

    const accepted = await withLeakList(
      () => Promise.reject(new TypeError("fetch failed")),
      () => flow.finish({ email, code, password }),
    );

    expect(accepted.ok).toBe(true);
    expect(await canSignIn(email, password)).toBe(true);
  });
});

it("has no other way to sign up, use a code or reset a password", async () => {
  const { person } = await signUp();
  const paths = [
    "/sign-up/email",
    "/sign-in/email-otp",
    "/email-otp/send-verification-otp",
    "/email-otp/check-verification-otp",
    "/email-otp/verify-email",
    "/email-otp/request-password-reset",
    "/email-otp/reset-password",
    "/forget-password/email-otp",
    "/request-password-reset",
    "/reset-password",
  ];

  const answers = await Promise.all(
    paths.map(async (path) => {
      const response = await post(path, {
        ...person,
        newPassword: newPassword(),
        otp: "12345678",
        token: "12345678",
        type: "sign-in",
      });
      return [path, response.status];
    }),
  );

  expect(answers).toEqual(paths.map((path) => [path, 404]));
});
