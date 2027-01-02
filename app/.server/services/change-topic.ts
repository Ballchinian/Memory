import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/client.ts";
import { topics } from "../db/schema/index.ts";
import type { Topic } from "./create-topic.ts";
import { NotFoundError } from "./errors.ts";

export async function changeTopic(input: {
  userId: string;
  topicId: string;
  change: Partial<Pick<Topic, "name" | "hiddenAt">>;
}): Promise<Topic> {
  const [topic] = await db
    .update(topics)
    .set(input.change)
    .where(
      and(
        eq(topics.id, input.topicId),
        eq(topics.userId, input.userId),
        isNull(topics.hiddenAt),
      ),
    )
    .returning();
  if (!topic) throw new NotFoundError("There is no such topic");
  return topic;
}
