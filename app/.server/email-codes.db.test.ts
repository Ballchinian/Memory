import { describe, expect, it, vi } from "vitest";
import {
  askForCode,
  canSignIn,
  countRowsContaining,
  newEmail,
  newPassword,
  post,
  readAnswer,
  readSession,
  resetting,
  signingUp,
  signUp,
  wrongCode,
} from "./testing/auth-client.ts";
import { codesSentTo } from "./testing/mailbox.ts";

vi.setConfig({ testTimeout: 30_000 });

describe.each([signingUp, resetting])("a code for $name", (flow) => {
  it("works once, even when it is used twice at the same time", async () => {
    const { email } = (await signUp()).person;
    const { code } = await askForCode(flow, email);
    const passwords = [newPassword(), newPassword()];

    const responses = await Promise.all(
      passwords.map((password) => flow.finish({ email, code, password })),
    );
    const again = newPassword();
    const reused = await flow.finish({ email, code, password: again });

    const succeeded = responses.map((response) => response.ok);
    expect(succeeded.filter(Boolean)).toHaveLength(1);
    expect(
      await Promise.all(
        passwords.map((password) => canSignIn(email, password)),
      ),
    ).toEqual(succeeded);
    expect(reused.ok).toBe(false);
    expect(await canSignIn(email, again)).toBe(false);
  });

  it("survives 2 wrong tries but not 3, until a new one is sent", async () => {
    const { email } = (await signUp()).person;
    const password = newPassword();
    const tryWrongCodes = async (code: string, tries: number) => {
      for (let step = 1; step <= tries; step += 1) {
        const wrong = wrongCode(code, step);
        const refused = await flow.finish({ email, code: wrong, password });
        expect(refused.ok).toBe(false);
      }
    };

    const dead = await askForCode(flow, email);
    await tryWrongCodes(dead.code, 3);
    const refused = await flow.finish({ email, code: dead.code, password });
    expect(refused.ok).toBe(false);
    expect(await canSignIn(email, password)).toBe(false);

    const alive = await askForCode(flow, email);
    await tryWrongCodes(alive.code, 2);
    await flow.finish({ email, code: alive.code, password });
    expect(await canSignIn(email, password)).toBe(true);
  });

  it("is used up by wrong tries made at the same time", async () => {
    const { email } = (await signUp()).person;
    const { code } = await askForCode(flow, email);
    const password = newPassword();

    for (let round = 0; round < 3; round += 1) {
      await Promise.all(
        [1, 2, 3].map((step) =>
          flow.finish({ email, code: wrongCode(code, step), password }),
        ),
      );
    }

    const refused = await flow.finish({ email, code, password });
    expect(refused.ok).toBe(false);
    expect(await canSignIn(email, password)).toBe(false);
  });

  it("is replaced when another is asked for", async () => {
    const { email } = (await signUp()).person;
    const password = newPassword();
    const earlier = await askForCode(flow, email);
    const latest = await askForCode(flow, email);

    const refused = await flow.finish({ email, code: earlier.code, password });
    expect(refused.ok).toBe(false);
    expect(await canSignIn(email, password)).toBe(false);

    await flow.finish({ email, code: latest.code, password });
    expect(await canSignIn(email, password)).toBe(true);
  });

  it("changes nothing for anyone but the address it was sent to", async () => {
    const { person: ann, response: annsSession } = await signUp();
    const { person: mallory } = await signUp();
    await askForCode(flow, ann.email);
    const { code } = await askForCode(flow, mallory.email);
    const password = newPassword();

    const stolen = await flow.finish({ email: ann.email, code, password });

    expect(stolen.ok).toBe(false);
    expect(await readSession(stolen)).toBeNull();
    expect(await canSignIn(ann.email, password)).toBe(false);
    expect(await canSignIn(ann.email, ann.password)).toBe(true);
    expect(await readSession(annsSession)).toEqual({
      user: { name: ann.name, email: ann.email },
    });
  });

  it("is never stored as sent", async () => {
    const { code } = await askForCode(flow, (await signUp()).person.email);

    expect(await countRowsContaining(code)).toBe(0);
  });
});

describe("the limit of 10 codes in 24 hours", () => {
  it("covers sign-up, reset and capitals, and keeps the last code", async () => {
    const { email } = (await signUp()).person;
    const capitals = email.toUpperCase();
    const signUpAnswers = [];
    for (let pair = 0; pair < 4; pair += 1) {
      signUpAnswers.push((await askForCode(signingUp, capitals)).answer);
      await askForCode(resetting, email);
    }
    const tenth = await askForCode(resetting, capitals);

    const overLimit = [
      await readAnswer(await post(signingUp.askPath, { email })),
      await readAnswer(await post(resetting.askPath, { email })),
    ];
    await askForCode(signingUp, newEmail());

    expect(overLimit).toEqual([signUpAnswers.at(0), tenth.answer]);
    expect(await codesSentTo(email)).toHaveLength(10);
    const password = newPassword();
    await resetting.finish({ email, code: tenth.code, password });
    expect(await canSignIn(email, password)).toBe(true);
  });
});
