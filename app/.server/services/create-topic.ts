import { z } from "zod";
import { db } from "../db/client.ts";
import { firstRow } from "../db/first-row.ts";
import { topics } from "../db/schema/index.ts";

const topicNameSchema = z.string().trim().min(1).max(100);

export type Topic = typeof topics.$inferSelect;

export async function createTopic(input: {
  userId: string;
  name: string;
}): Promise<Topic> {
  const name = topicNameSchema.parse(input.name);
  return firstRow(
    await db.insert(topics).values({ userId: input.userId, name }).returning(),
  );
}
