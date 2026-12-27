import { eq, sql } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import { db } from "./db/client.ts";
import { user } from "./db/schema/index.ts";
import { createTopic } from "./services/create-topic.ts";
import { getSettings } from "./services/get-settings.ts";
import { listTopics } from "./services/list-topics.ts";
import {
  askForCode,
  canSignIn,
  newEmail,
  newPassword,
  newPerson,
  post,
  readAnswer,
  readSession,
  signingUp,
  signUp,
  usersWithEmail,
  wrongCode,
} from "./testing/auth-client.ts";
import { only } from "./testing/fixtures.ts";
import { codesSentTo, waitFor } from "./testing/mailbox.ts";

vi.setConfig({ testTimeout: 20_000 });

async function makeOlder(email: string) {
  const yesterday = sql`now() - interval '25 hours'`;
  await db
    .update(user)
    .set({ createdAt: yesterday, updatedAt: yesterday })
    .where(eq(user.email, email));
}

it("creates a verified account and signs the person in straight away", async () => {
  const { person, response } = await signUp();
  const { name, email, password } = person;

  expect(await readSession(response)).toEqual({ user: { name, email } });
  expect(only(await usersWithEmail(email))).toMatchObject({
    name,
    emailVerified: true,
  });
  expect(await canSignIn(email, password)).toBe(true);
});

it.each([
  ["a valid time zone", { timeZone: "Asia/Tokyo" }, "Asia/Tokyo"],
  ["no time zone", {}, "UTC"],
  ["a time zone that does not exist", { timeZone: "Mars/Olympus" }, "UTC"],
  ["a time zone that is not text", { timeZone: 42 }, "UTC"],
])("signs up someone with %s", async (_, extra, timeZone) => {
  const person = newPerson();
  const { code } = await askForCode(signingUp, person.email);

  const completed = await post("/sign-up/complete", {
    ...person,
    ...extra,
    code,
  });

  expect(completed.ok).toBe(true);
  const { id: userId } = only(await usersWithEmail(person.email));
  expect(await getSettings({ userId })).toMatchObject({ timeZone });
});

it("ignores whatever someone else submitted earlier for the address", async () => {
  const ann = { ...newPerson(), name: "Ann", timeZone: "Asia/Tokyo" };
  const planted = {
    email: ann.email,
    name: "Mallory",
    password: newPassword(),
    timeZone: "Europe/Paris",
  };
  await post("/sign-up/request-code", planted);
  const firstCode = await waitFor("the first code", async () =>
    (await codesSentTo(ann.email)).at(0),
  );
  await post("/sign-up/complete", { ...planted, code: wrongCode(firstCode) });
  const { code } = await askForCode(signingUp, ann.email);
  const guess = await post("/sign-up/complete", {
    ...planted,
    code: wrongCode(code),
  });
  expect(guess.ok).toBe(false);
  expect(await canSignIn(ann.email, planted.password)).toBe(false);

  const completed = await post("/sign-up/complete", { ...ann, code });

  expect(await readSession(completed)).toEqual({
    user: { name: "Ann", email: ann.email },
  });
  expect(await readSession(guess)).toBeNull();
  expect(await canSignIn(ann.email, ann.password)).toBe(true);
  expect(await canSignIn(ann.email, planted.password)).toBe(false);
  const { id: userId } = only(await usersWithEmail(ann.email));
  expect(await getSettings({ userId })).toMatchObject({
    timeZone: "Asia/Tokyo",
  });
});

it("answers the same for an address that already has an account", async () => {
  const { person } = await signUp();

  const taken = await askForCode(signingUp, person.email);
  const fresh = await askForCode(signingUp, newEmail());

  expect(fresh.answer.status).toBe(200);
  expect(taken.answer).toEqual(fresh.answer);
});

it("changes only the password when the owner signs up again", async () => {
  const { person } = await signUp({ timeZone: "Asia/Tokyo" });
  const { id: userId } = only(await usersWithEmail(person.email));
  const topic = await createTopic({ userId, name: "Capitals" });
  const { code } = await askForCode(signingUp, person.email);
  const password = newPassword();

  const completed = await post("/sign-up/complete", {
    email: person.email,
    code,
    name: "Another Name",
    password,
    timeZone: "Europe/Paris",
  });

  expect(completed.ok).toBe(true);
  expect(await canSignIn(person.email, password)).toBe(true);
  expect(await canSignIn(person.email, person.password)).toBe(false);
  expect(only(await usersWithEmail(person.email))).toMatchObject({
    id: userId,
    name: person.name,
  });
  expect(await getSettings({ userId })).toMatchObject({
    timeZone: "Asia/Tokyo",
  });
  expect(await listTopics({ userId })).toEqual([topic]);
});

it("treats an address as the same whatever its capitals", async () => {
  const person = newPerson();
  const { code } = await askForCode(signingUp, person.email.toUpperCase());

  const completed = await post("/sign-up/complete", { ...person, code });

  expect(completed.ok).toBe(true);
  expect(await canSignIn(person.email.toUpperCase(), person.password)).toBe(
    true,
  );
});

it("makes one account when a new address signs up twice at once", async () => {
  const person = newPerson();
  const normal = await askForCode(signingUp, newEmail());

  const responses = await Promise.all([
    post("/sign-up/request-code", { email: person.email }),
    post("/sign-up/request-code", { email: person.email.toUpperCase() }),
  ]);

  const answers = await Promise.all(responses.map(readAnswer));
  expect(answers).toEqual([normal.answer, normal.answer]);
  const codes = await waitFor("both codes", async () => {
    const sent = await codesSentTo(person.email);
    return sent.length === 2 ? sent : undefined;
  });
  const completed: boolean[] = [];
  for (const code of codes) {
    const response = await post("/sign-up/complete", { ...person, code });
    completed.push(response.ok);
  }
  expect(completed.filter(Boolean)).toHaveLength(1);
  expect(await usersWithEmail(person.email)).toHaveLength(1);
});

it("removes a sign-up left unfinished for over 24 hours", async () => {
  const email = newEmail();
  await askForCode(signingUp, email);
  await makeOlder(email);

  await askForCode(signingUp, newEmail());

  expect(await usersWithEmail(email)).toEqual([]);
});

it("lets someone finish with a new code a day after they first asked", async () => {
  const person = newPerson();
  await askForCode(signingUp, person.email);
  await makeOlder(person.email);

  const { code } = await askForCode(signingUp, person.email);
  await askForCode(signingUp, newEmail());
  const completed = await post("/sign-up/complete", { ...person, code });

  expect(completed.ok).toBe(true);
  expect(await canSignIn(person.email, person.password)).toBe(true);
});

it("never removes a finished account, even if its owner asks again", async () => {
  const { person, response } = await signUp();
  await makeOlder(person.email);

  await askForCode(signingUp, person.email);
  await askForCode(signingUp, newEmail());

  expect(await readSession(response)).not.toBeNull();
  expect(await canSignIn(person.email, person.password)).toBe(true);
});
