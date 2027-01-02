import { asc, eq } from "drizzle-orm";
import { db } from "../db/client.ts";
import { visibleTopics } from "../db/schema/index.ts";
import type { Topic } from "./create-topic.ts";

export function listTopics({ userId }: { userId: string }): Promise<Topic[]> {
  return db
    .select()
    .from(visibleTopics)
    .where(eq(visibleTopics.userId, userId))
    .orderBy(asc(visibleTopics.name), asc(visibleTopics.id));
}
