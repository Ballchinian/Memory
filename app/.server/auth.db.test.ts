import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { expect, it } from "vitest";
import { z } from "zod";
import { auth } from "./auth.ts";
import { db, pool } from "./db/client.ts";
import { user } from "./db/schema/index.ts";
import { getSettings } from "./services/get-settings.ts";
import { only } from "./testing/fixtures.ts";

const site = "http://localhost:5173";
const sessionSchema = z
  .object({ user: z.object({ name: z.string(), email: z.string() }) })
  .nullable();

function post(path: string, body: Record<string, unknown>): Promise<Response> {
  return auth.handler(
    new Request(`${site}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: site },
      body: JSON.stringify(body),
    }),
  );
}

async function readSession(signedIn: Response) {
  const cookie = signedIn.headers
    .getSetCookie()
    .map((header) => header.split(";", 1).join(""))
    .join("; ");
  const response = await auth.handler(
    new Request(`${site}/api/auth/get-session`, { headers: { cookie } }),
  );
  return sessionSchema.parse(await response.json());
}

function newPerson() {
  return {
    name: "Ada Example",
    email: `${randomUUID()}@example.com`,
    password: `correct-${randomUUID()}`,
  };
}

function usersWithEmail(email: string) {
  return db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${email.toLowerCase()}`);
}

async function countRowsContaining(text: string): Promise<number> {
  const tables = await pool.query<{ name: string }>(
    `SELECT format('%I.%I', schemaname, tablename) AS name
     FROM pg_tables WHERE schemaname = 'public'`,
  );
  let count = 0;
  for (const { name } of tables.rows) {
    const found = await pool.query(
      `SELECT 1 FROM ${name} AS saved WHERE strpos(saved::text, $1) > 0`,
      [text],
    );
    count += found.rows.length;
  }
  return count;
}

it("signs a new person up and in, and the session identifies them", async () => {
  const { name, email, password } = newPerson();

  const signedUp = await post("/sign-up/email", { name, email, password });
  const signedIn = await post("/sign-in/email", { email, password });

  expect(signedUp.status).toBe(200);
  expect(signedIn.status).toBe(200);
  expect(await readSession(signedIn)).toEqual({ user: { name, email } });
});

it("fails the same way for a wrong password and an unknown email", async () => {
  const person = newPerson();
  await post("/sign-up/email", person);
  const password = `wrong-${randomUUID()}`;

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
  expect(unknownEmail.status).toBe(wrongPassword.status);
  expect(await unknownEmail.text()).toBe(await wrongPassword.text());
});

it("keeps one account per email address, whatever its capitals", async () => {
  const first = newPerson();
  const email = first.email.toUpperCase();
  const second = { ...newPerson(), email };
  await post("/sign-up/email", first);

  await post("/sign-up/email", second);

  expect(await usersWithEmail(email)).toHaveLength(1);
  const asFirst = await post("/sign-in/email", first);
  expect(await readSession(asFirst)).toMatchObject({
    user: { email: first.email },
  });
  const asSecond = await post("/sign-in/email", second);
  expect(await readSession(asSecond)).toBeNull();
});

it("creates one account when the same email signs up twice at once", async () => {
  const person = newPerson();

  await Promise.all([
    post("/sign-up/email", person),
    post("/sign-up/email", { ...person, email: person.email.toUpperCase() }),
  ]);

  expect(await usersWithEmail(person.email)).toHaveLength(1);
});

it("refuses a password of 11 characters and accepts one of 12", async () => {
  const person = newPerson();

  const tooShort = await post("/sign-up/email", {
    ...person,
    password: "kf83hd0qmz6",
  });
  expect(tooShort.ok).toBe(false);
  expect(await usersWithEmail(person.email)).toEqual([]);

  const longEnough = await post("/sign-up/email", {
    ...person,
    password: "kf83hd0qmz61",
  });
  expect(longEnough.status).toBe(200);
});

it("never stores a password as typed", async () => {
  const person = newPerson();

  await post("/sign-up/email", person);

  expect(await countRowsContaining(person.email)).toBeGreaterThan(0);
  expect(await countRowsContaining(person.password)).toBe(0);
});

it.each([
  ["a valid time zone", { timeZone: "Asia/Tokyo" }, "Asia/Tokyo"],
  ["no time zone", {}, "UTC"],
  ["a time zone that does not exist", { timeZone: "Mars/Olympus" }, "UTC"],
  ["a time zone that is not text", { timeZone: 42 }, "UTC"],
])("signs up someone with %s", async (_, extra, timeZone) => {
  const person = newPerson();

  const signedUp = await post("/sign-up/email", { ...person, ...extra });

  expect(signedUp.status).toBe(200);
  const { id: userId } = only(await usersWithEmail(person.email));
  expect(await getSettings({ userId })).toEqual({
    targetRecall: 0.9,
    timeZone,
  });
});

it("deleting a user ends their session and their sign-in", async () => {
  const person = newPerson();
  await post("/sign-up/email", person);
  const signedIn = await post("/sign-in/email", person);
  const { id } = only(await usersWithEmail(person.email));

  await pool.query('DELETE FROM "user" WHERE id = $1', [id]);

  expect(await readSession(signedIn)).toBeNull();
  const again = await post("/sign-in/email", person);
  expect(again.ok).toBe(false);
});
