import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";

const mailpit = "http://localhost:8025/api/v1";
const searchSchema = z.object({
  messages: z.array(z.object({ ID: z.string() })),
});
const messageSchema = z.object({ Subject: z.string(), Text: z.string() });

export type Email = { id: string; subject: string; text: string };

export function codeIn(email: Email): string | undefined {
  return /(?<!\d)\d{8}(?!\d)/.exec(email.text)?.[0];
}

export async function emailsTo(address: string): Promise<Email[]> {
  const query = encodeURIComponent(`to:"${address.toLowerCase()}"`);
  const found = searchSchema.parse(
    await readJson(`${mailpit}/search?query=${query}`),
  );
  return Promise.all(
    found.messages.map(async ({ ID: id }) => {
      const message = messageSchema.parse(
        await readJson(`${mailpit}/message/${id}`),
      );
      return { id, subject: message.Subject, text: message.Text };
    }),
  );
}

export async function codesSentTo(address: string): Promise<string[]> {
  const emails = await emailsTo(address);
  return emails.map(codeIn).filter((code) => code !== undefined);
}

export async function waitFor<T>(
  description: string,
  find: () => Promise<T | undefined>,
): Promise<T> {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const found = await find();
    if (found !== undefined) return found;
    await delay(50);
  }
  throw new Error(`Gave up waiting for ${description}`);
}

async function readJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Mailpit answered ${response.status}`);
  return response.json();
}
