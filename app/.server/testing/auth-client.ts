import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { auth } from "../auth.ts";
import { db, pool } from "../db/client.ts";
import { user } from "../db/schema/index.ts";
import { codeIn, emailsTo, waitFor } from "./mailbox.ts";

const site = "http://localhost:5173";
const sessionSchema = z
  .object({ user: z.object({ name: z.string(), email: z.string() }) })
  .nullable();

export type Person = { name: string; email: string; password: string };
type NewPassword = { email: string; code: string; password: string };

export const signingUp = {
  name: "signing up",
  askPath: "/sign-up/request-code",
  finish: (input: NewPassword) =>
    post("/sign-up/complete", { name: "Another Name", ...input }),
};

export const resetting = {
  name: "resetting a password",
  askPath: "/password/request-code",
  finish: (input: NewPassword) => post("/password/reset", input),
};

export type Flow = typeof signingUp;

export function post(
  path: string,
  body: Record<string, unknown>,
): Promise<Response> {
  return auth.handler(
    new Request(`${site}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: site },
      body: JSON.stringify(body),
    }),
  );
}

export async function readAnswer(response: Response) {
  return { status: response.status, body: await response.text() };
}

export async function readSession(signedIn: Response) {
  const cookie = signedIn.headers
    .getSetCookie()
    .map((header) => header.split(";", 1).join(""))
    .join("; ");
  const response = await auth.handler(
    new Request(`${site}/api/auth/get-session`, { headers: { cookie } }),
  );
  return sessionSchema.parse(await response.json());
}

// Addresses hold no digits, so they can't be mistaken for a code in an email.
export function newEmail(): string {
  const letters = randomUUID().replace(/\d/g, (digit) =>
    "ghijklmnop".charAt(Number(digit)),
  );
  return `${letters}@example.com`;
}

export function newPassword(): string {
  return `correct-${randomUUID()}`;
}

export function newPerson(): Person {
  return { name: "Ada Example", email: newEmail(), password: newPassword() };
}

export async function askForCode(flow: Flow, email: string) {
  const earlier = new Set((await emailsTo(email)).map(({ id }) => id));
  const answer = await readAnswer(await post(flow.askPath, { email }));
  const code = await waitFor(`a code for ${flow.name}`, async () => {
    const arrived = (await emailsTo(email)).filter(
      ({ id }) => !earlier.has(id),
    );
    return arrived.map(codeIn).find((found) => found !== undefined);
  });
  return { answer, code };
}

export async function signUp(extra: { timeZone?: string } = {}) {
  const person = newPerson();
  const { code } = await askForCode(signingUp, person.email);
  const response = await post("/sign-up/complete", {
    ...person,
    ...extra,
    code,
  });
  if (!response.ok) {
    throw new Error(`Sign-up answered ${response.status}`);
  }
  return { person, response };
}

export async function canSignIn(
  email: string,
  password: string,
): Promise<boolean> {
  const response = await post("/sign-in/email", { email, password });
  return response.ok;
}

export function wrongCode(code: string, step = 1): string {
  return String((Number(code) + step) % 100_000_000).padStart(8, "0");
}

export function usersWithEmail(email: string) {
  return db
    .select()
    .from(user)
    .where(sql`lower(${user.email}) = ${email.toLowerCase()}`);
}

export async function countRowsContaining(text: string): Promise<number> {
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
