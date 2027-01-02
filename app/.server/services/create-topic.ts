import { z } from "zod";
import { db } from "../db/client.ts";
import { firstRow } from "../db/first-row.ts";
import { topics } from "../db/schema/index.ts";

export const topicSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name for the topic.")
    .max(100, "Use at most 100 characters."),
});

export type Topic = typeof topics.$inferSelect;

export async function createTopic(input: {
  userId: string;
  name: string;
}): Promise<Topic> {
  const { name } = topicSchema.parse(input);
  return firstRow(
    await db.insert(topics).values({ userId: input.userId, name }).returning(),
  );
}
