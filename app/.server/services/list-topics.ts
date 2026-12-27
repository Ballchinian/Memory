import { asc, eq } from "drizzle-orm";
import { db } from "../db/client.ts";
import { topics } from "../db/schema/index.ts";
import type { Topic } from "./create-topic.ts";

export function listTopics({ userId }: { userId: string }): Promise<Topic[]> {
  return db
    .select()
    .from(topics)
    .where(eq(topics.userId, userId))
    .orderBy(asc(topics.name), asc(topics.id));
}
