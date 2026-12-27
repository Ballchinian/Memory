import { randomUUID } from "node:crypto";
import type { APIRequestContext } from "@playwright/test";
import { codesSentTo, waitFor } from "../../app/.server/testing/mailbox.ts";

export type Person = { name: string; email: string; password: string };

export function newPerson(): Person {
  // Without digits, so an address can't be mistaken for a code in an email.
  const letters = randomUUID().replace(/\d/g, (digit) =>
    "ghijklmnop".charAt(Number(digit)),
  );
  return {
    name: "Ada Example",
    email: `${letters}@example.com`,
    password: `correct-${randomUUID()}`,
  };
}

/** Waits for a code that is not one of the earlier ones. */
export function newCode(email: string, earlier: string[] = []) {
  return waitFor("a code by email", async () =>
    (await codesSentTo(email)).find((code) => !earlier.includes(code)),
  );
}

export async function signUpWithoutScreens(
  request: APIRequestContext,
  { origin, timeZone }: { origin: string; timeZone?: string },
): Promise<Person> {
  const person = newPerson();
  const post = async (step: string, data: Record<string, string>) => {
    const response = await request.post(`/api/auth/sign-up/${step}`, {
      headers: { origin },
      data,
    });
    if (!response.ok()) {
      throw new Error(`Sign-up ${step} answered ${response.status()}`);
    }
  };
  await post("request-code", { email: person.email });
  await post("complete", {
    ...person,
    ...(timeZone && { timeZone }),
    code: await newCode(person.email),
  });
  return person;
}
