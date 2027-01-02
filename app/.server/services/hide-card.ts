import { eq } from "drizzle-orm";
import { db } from "../db/client.ts";
import { firstRow } from "../db/first-row.ts";
import { cards } from "../db/schema/index.ts";
import { lockCard } from "./lock-card.ts";

export async function hideCard(input: {
  userId: string;
  cardId: string;
  now: Date;
}): Promise<{ topicId: string }> {
  const { userId, cardId, now } = input;
  return db.transaction(async (tx) => {
    await lockCard(tx, { userId, cardId });
    return firstRow(
      await tx
        .update(cards)
        .set({ hiddenAt: now })
        .where(eq(cards.id, cardId))
        .returning({ topicId: cards.topicId }),
    );
  });
}
