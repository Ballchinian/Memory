import { expect, it, vi } from "vitest";
import { defaultSettings } from "../domain/settings.ts";
import { auth } from "./auth.ts";
import { getSettings } from "./services/get-settings.ts";
import { listTopics } from "./services/list-topics.ts";
import { recordReview } from "./services/record-review.ts";
import { updateSettings } from "./services/update-settings.ts";
import {
  askForCode,
  canSignIn,
  countRowsContaining,
  newEmail,
  newPassword,
  post,
  readSession,
  resetting,
  signingUp,
  signUp,
  usersWithEmail,
} from "./testing/auth-client.ts";
import {
  makeCard,
  makeReviewInput,
  only,
  savedReviews,
  savedSchedule,
} from "./testing/fixtures.ts";
import { codeIn, emailsTo, waitFor } from "./testing/mailbox.ts";

vi.setConfig({ testTimeout: 20_000 });

const site = "http://localhost:5173";

function postSignedIn(
  path: string,
  signedIn: Response,
  body: Record<string, unknown>,
) {
  const cookie = signedIn.headers
    .getSetCookie()
    .map((header) => header.split(";", 1).join(""))
    .join("; ");
  return auth.handler(
    new Request(`${site}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: site, cookie },
      body: JSON.stringify(body),
    }),
  );
}

function deleteAccount(signedIn: Response, body: Record<string, unknown>) {
  return postSignedIn("/account/delete", signedIn, body);
}

async function findUserId(email: string) {
  return only(await usersWithEmail(email)).id;
}

async function signUpAndStudy() {
  const { person, response } = await signUp();
  const userId = await findUserId(person.email);
  await updateSettings({
    userId,
    settings: { targetRecall: 0.95, timeZone: "Europe/London" },
  });
  const card = await makeCard(userId);
  await recordReview(await makeReviewInput({ userId, cardId: card.id }));
  return { person, response, userId, cardId: card.id };
}

it("deletes the account and everything that belongs to it", async () => {
  const { person, response, userId, cardId } = await signUpAndStudy();
  expect(await savedReviews(cardId)).toHaveLength(1);

  const deleted = await deleteAccount(response, { password: person.password });

  expect(deleted.status).toBe(200);
  expect(await countRowsContaining(userId)).toBe(0);
  expect(await countRowsContaining(cardId)).toBe(0);
  expect(await canSignIn(person.email, person.password)).toBe(false);
});

it("signs out every device", async () => {
  const { person, response } = await signUp();
  const otherDevice = await post("/sign-in/email", person);
  expect(await readSession(otherDevice)).not.toBeNull();

  const deleted = await deleteAccount(response, { password: person.password });

  expect(deleted.status).toBe(200);
  expect(await readSession(response)).toBeNull();
  expect(await readSession(otherDevice)).toBeNull();
});

it("clears the session cookie", async () => {
  const { person, response } = await signUp();
  const findCookie = (from: Response) =>
    only(
      from.headers
        .getSetCookie()
        .filter((header) => /^[^=]*session_token=/.test(header)),
    );
  const [name] = findCookie(response).split("=", 1);

  const deleted = await deleteAccount(response, { password: person.password });

  expect(deleted.status).toBe(200);
  const cleared = findCookie(deleted);
  expect(cleared.startsWith(`${name}=;`)).toBe(true);
  expect(cleared).toMatch(/max-age=0(;|$)|expires=thu, 01 jan 1970/i);
});

it("forgets the email address, and a code sent to it stops working", async () => {
  const { person, response } = await signUp();
  const { email } = person;
  const { code } = await askForCode(resetting, email);

  const deleted = await deleteAccount(response, { password: person.password });

  expect(deleted.status).toBe(200);
  expect(await countRowsContaining(email)).toBe(0);
  const password = newPassword();
  for (const flow of [resetting, signingUp]) {
    expect((await flow.finish({ email, code, password })).ok).toBe(false);
  }
  expect(await canSignIn(email, password)).toBe(false);
});

it("emails a confirmation without a code", async () => {
  const { person, response } = await signUp();

  const deleted = await deleteAccount(response, { password: person.password });

  expect(deleted.status).toBe(200);
  const confirmation = await waitFor("the confirmation", async () =>
    (await emailsTo(person.email)).find(({ subject }) =>
      /delet/i.test(subject),
    ),
  );
  expect(confirmation.subject).toMatch(/account/i);
  expect(codeIn(confirmation)).toBeUndefined();
});

it("leaves everyone else's account, cards, reviews and session alone", async () => {
  const leaving = await signUpAndStudy();
  const staying = await signUpAndStudy();
  const readStaying = async () => ({
    session: await readSession(staying.response),
    settings: await getSettings({ userId: staying.userId }),
    schedule: await savedSchedule(staying.cardId),
    reviews: await savedReviews(staying.cardId),
    rows: await countRowsContaining(staying.userId),
  });
  const before = await readStaying();
  expect(before.session).not.toBeNull();

  const deleted = await deleteAccount(leaving.response, {
    password: leaving.person.password,
  });

  expect(deleted.status).toBe(200);
  expect(await readStaying()).toEqual(before);
  const { email, password } = staying.person;
  expect(await canSignIn(email, password)).toBe(true);
});

it("leaves a code sent to a similar address working", async () => {
  const { person, response } = await signUp();
  const email = `x${person.email}`;
  const { code } = await askForCode(signingUp, email);

  const deleted = await deleteAccount(response, { password: person.password });

  expect(deleted.status).toBe(200);
  const finished = await signingUp.finish({
    email,
    code,
    password: newPassword(),
  });
  expect(finished.ok).toBe(true);
});

it("deletes nothing and sends nothing for someone else's password", async () => {
  const { person, response, userId } = await signUpAndStudy();
  const { person: someoneElse } = await signUp();
  const emails = await waitFor("both sign-up emails", async () => {
    const arrived = await emailsTo(person.email);
    return arrived.length === 2 ? arrived : undefined;
  });
  const rows = await countRowsContaining(userId);

  const refused = await deleteAccount(response, {
    password: someoneElse.password,
  });

  expect(refused.status).toBe(400);
  expect(await refused.json()).toMatchObject({ code: "INVALID_PASSWORD" });
  expect(await countRowsContaining(userId)).toBe(rows);
  expect(await readSession(response)).not.toBeNull();
  await askForCode(signingUp, newEmail());
  expect(await emailsTo(person.email)).toHaveLength(emails.length);
});

it.each([{}, { password: "" }])(
  "refuses %j right after signing up, until the password is typed",
  async (body) => {
    const { person, response, userId } = await signUpAndStudy();
    const rows = await countRowsContaining(userId);

    const refused = await deleteAccount(response, body);

    expect(refused.status).toBeGreaterThanOrEqual(400);
    expect(refused.status).toBeLessThan(500);
    expect(await countRowsContaining(userId)).toBe(rows);
    expect(await readSession(response)).not.toBeNull();
    const { password } = person;
    expect((await deleteAccount(response, { password })).status).toBe(200);
  },
);

it("refuses the right password from someone who isn't signed in", async () => {
  const { person, response, userId } = await signUpAndStudy();
  const signedOut = await post("/sign-in/email", person);
  expect((await postSignedIn("/sign-out", signedOut, {})).ok).toBe(true);
  const rows = await countRowsContaining(userId);

  const withoutCookie = await post("/account/delete", person);
  const withOldCookie = await deleteAccount(signedOut, person);

  expect(withoutCookie.status).toBe(401);
  expect(withOldCookie.status).toBe(401);
  expect(await countRowsContaining(userId)).toBe(rows);
  expect(await readSession(response)).not.toBeNull();
});

it("lets the same address sign up again and start with nothing", async () => {
  const { person, response } = await signUpAndStudy();
  const { email } = person;
  const deleted = await deleteAccount(response, { password: person.password });
  expect(deleted.status).toBe(200);

  const { code } = await askForCode(signingUp, email);
  const password = newPassword();
  const again = await signingUp.finish({ email, code, password });

  expect(await readSession(again)).toMatchObject({ user: { email } });
  expect(await readSession(response)).toBeNull();
  const userId = await findUserId(email);
  expect(await listTopics({ userId })).toEqual([]);
  expect(await getSettings({ userId })).toEqual(defaultSettings);
});
