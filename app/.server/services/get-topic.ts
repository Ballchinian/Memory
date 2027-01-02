import { and, asc, eq } from "drizzle-orm";
import { db } from "../db/client.ts";
import { visibleCards, visibleTopics } from "../db/schema/index.ts";
import type { Card } from "./create-card.ts";
import type { Topic } from "./create-topic.ts";
import { NotFoundError } from "./errors.ts";

export async function getTopic(input: {
  userId: string;
  topicId: string;
}): Promise<Topic & { cards: Card[] }> {
  const [topic] = await db
    .select()
    .from(visibleTopics)
    .where(
      and(
        eq(visibleTopics.id, input.topicId),
        eq(visibleTopics.userId, input.userId),
      ),
    );
  if (!topic) throw new NotFoundError("There is no such topic");

  const topicCards = await db
    .select()
    .from(visibleCards)
    .where(
      and(
        eq(visibleCards.topicId, topic.id),
        eq(visibleCards.userId, input.userId),
      ),
    )
    .orderBy(asc(visibleCards.createdAt), asc(visibleCards.id));
  return { ...topic, cards: topicCards };
}
