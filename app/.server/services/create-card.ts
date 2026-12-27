import { and, eq } from "drizzle-orm";
import {
  type PracticeMethodId,
  practiceMethods,
} from "../../domain/practice/methods.ts";
import { fsrsScheduler } from "../../domain/scheduling/fsrs-adapter.ts";
import { db } from "../db/client.ts";
import { firstRow } from "../db/first-row.ts";
import { cardSchedules, cards, topics } from "../db/schema/index.ts";
import { NotFoundError } from "./errors.ts";

export type Card = typeof cards.$inferSelect;

export async function createCard(input: {
  userId: string;
  topicId: string;
  method: PracticeMethodId;
  content: unknown;
  now: Date;
}): Promise<Card> {
  const { userId, topicId, method, now } = input;
  const content = practiceMethods[method].content.parse(input.content);

  return db.transaction(async (tx) => {
    const [topic] = await tx
      .select({ id: topics.id })
      .from(topics)
      .where(and(eq(topics.id, topicId), eq(topics.userId, userId)));
    if (!topic) throw new NotFoundError("There is no such topic");

    const card = firstRow(
      await tx
        .insert(cards)
        .values({ userId, topicId, method, content, createdAt: now })
        .returning(),
    );
    await tx
      .insert(cardSchedules)
      .values({ userId, cardId: card.id, ...fsrsScheduler.newCard({ now }) });
    return card;
  });
}
