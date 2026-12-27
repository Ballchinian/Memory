import { expect, it, vi } from "vitest";
import {
  askForCode,
  canSignIn,
  newEmail,
  newPassword,
  post,
  readAnswer,
  readSession,
  resetting,
  signingUp,
  signUp,
} from "./testing/auth-client.ts";
import { codeIn, emailsTo, waitFor } from "./testing/mailbox.ts";

vi.setConfig({ testTimeout: 20_000 });

it("replaces the password and ends every earlier session", async () => {
  const { person, response: firstDevice } = await signUp();
  const secondDevice = await post("/sign-in/email", person);
  expect(await readSession(firstDevice)).not.toBeNull();
  expect(await readSession(secondDevice)).not.toBeNull();
  const { code } = await askForCode(resetting, person.email);
  const password = newPassword();

  const reset = await post("/password/reset", {
    email: person.email,
    code,
    password,
  });

  expect(reset.ok).toBe(true);
  expect(await canSignIn(person.email, password)).toBe(true);
  expect(await canSignIn(person.email, person.password)).toBe(false);
  expect(await readSession(firstDevice)).toBeNull();
  expect(await readSession(secondDevice)).toBeNull();
});

it("answers the same for an address without an account", async () => {
  const { person } = await signUp();

  const known = await askForCode(resetting, person.email);
  const unknown = await post("/password/request-code", { email: newEmail() });

  expect(known.answer.status).toBe(200);
  expect(await readAnswer(unknown)).toEqual(known.answer);
});

it("sends an unknown address nothing, and leaves it free to sign up", async () => {
  const email = newEmail();
  for (let ask = 0; ask < 10; ask += 1) {
    await post("/password/request-code", { email });
  }

  await askForCode(signingUp, email);

  expect(await emailsTo(email)).toHaveLength(1);
});

it("tells the owner their password was set, without code or password", async () => {
  const { person } = await signUp();
  const { code } = await askForCode(resetting, person.email);
  const earlier = new Set(
    (await emailsTo(person.email)).map((email) => email.id),
  );
  const password = newPassword();

  await post("/password/reset", { email: person.email, code, password });

  const notice = await waitFor("the notice", async () =>
    (await emailsTo(person.email)).find(({ id }) => !earlier.has(id)),
  );
  const everything = `${notice.subject}\n${notice.text}`;
  expect(everything).toMatch(/password/i);
  expect(codeIn(notice)).toBeUndefined();
  expect(everything).not.toContain(code);
  expect(everything).not.toContain(password);
});

it("treats an unfinished sign-up as having no account", async () => {
  const email = newEmail();
  const { code } = await askForCode(signingUp, email);
  const password = newPassword();

  const asked = await post("/password/request-code", { email });
  const reset = await post("/password/reset", { email, code, password });
  await askForCode(resetting, (await signUp()).person.email);

  expect(asked.status).toBe(200);
  expect(reset.ok).toBe(false);
  expect(await canSignIn(email, password)).toBe(false);
  expect(await emailsTo(email)).toHaveLength(1);
});
