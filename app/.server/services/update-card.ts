import { eq, sql } from "drizzle-orm";
import { practiceMethods } from "../../domain/practice/methods.ts";
import { fsrsScheduler } from "../../domain/scheduling/fsrs-adapter.ts";
import { db } from "../db/client.ts";
import { firstRow } from "../db/first-row.ts";
import { cardSchedules, cards, cardVersions } from "../db/schema/index.ts";
import { lockCard, ownedSchedule } from "./lock-card.ts";

export async function updateCard(input: {
  userId: string;
  cardId: string;
  content: unknown;
  startAgain: boolean;
  now: Date;
}): Promise<{ topicId: string }> {
  const { userId, cardId, startAgain, now } = input;

  return db.transaction(async (tx) => {
    const { method, schedule } = await lockCard(tx, { userId, cardId });
    const content = practiceMethods[method].content.parse(input.content);

    const { topicId, version } = firstRow(
      await tx
        .update(cards)
        .set({ version: sql`${cards.version} + 1` })
        .where(eq(cards.id, cardId))
        .returning({ topicId: cards.topicId, version: cards.version }),
    );
    await tx
      .insert(cardVersions)
      .values({ userId, cardId, version, content, createdAt: now });
    await tx
      .update(cardSchedules)
      .set({
        ...(startAgain ? fsrsScheduler.newCard({ now }) : {}),
        revision: schedule.revision + 1,
      })
      .where(ownedSchedule({ userId, cardId }));
    return { topicId };
  });
}
