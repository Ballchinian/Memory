import { and, eq } from "drizzle-orm";
import {
  type PracticeMethodId,
  practiceMethods,
} from "../../domain/practice/methods.ts";
import { fsrsScheduler } from "../../domain/scheduling/fsrs-adapter.ts";
import { db } from "../db/client.ts";
import { firstRow } from "../db/first-row.ts";
import {
  cardSchedules,
  cards,
  cardVersions,
  visibleCards,
  visibleTopics,
} from "../db/schema/index.ts";
import { NotFoundError } from "./errors.ts";

export type Card = typeof visibleCards.$inferSelect;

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
      .select({ id: visibleTopics.id })
      .from(visibleTopics)
      .where(
        and(eq(visibleTopics.id, topicId), eq(visibleTopics.userId, userId)),
      );
    if (!topic) throw new NotFoundError("There is no such topic");

    const { id: cardId, version } = firstRow(
      await tx
        .insert(cards)
        .values({ userId, topicId, method, createdAt: now })
        .returning({ id: cards.id, version: cards.version }),
    );
    await tx.insert(cardVersions).values({
      userId,
      cardId,
      version,
      content,
      createdAt: now,
    });
    await tx
      .insert(cardSchedules)
      .values({ userId, cardId, ...fsrsScheduler.newCard({ now }) });
    return firstRow(
      await tx.select().from(visibleCards).where(eq(visibleCards.id, cardId)),
    );
  });
}
