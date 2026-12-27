import { and, asc, eq } from "drizzle-orm";
import { db } from "../db/client.ts";
import { cards, topics } from "../db/schema/index.ts";
import type { Card } from "./create-card.ts";
import type { Topic } from "./create-topic.ts";
import { NotFoundError } from "./errors.ts";

export async function getTopic(input: {
  userId: string;
  topicId: string;
}): Promise<Topic & { cards: Card[] }> {
  const [topic] = await db
    .select()
    .from(topics)
    .where(and(eq(topics.id, input.topicId), eq(topics.userId, input.userId)));
  if (!topic) throw new NotFoundError("There is no such topic");

  const topicCards = await db
    .select()
    .from(cards)
    .where(and(eq(cards.topicId, topic.id), eq(cards.userId, input.userId)))
    .orderBy(asc(cards.createdAt), asc(cards.id));
  return { ...topic, cards: topicCards };
}
