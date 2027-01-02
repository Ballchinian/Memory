import { and, eq } from "drizzle-orm";
import type { db } from "../db/client.ts";
import { cardSchedules, visibleCards } from "../db/schema/index.ts";
import { NotFoundError } from "./errors.ts";

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type CardOwner = { userId: string; cardId: string };

export function ownedSchedule({ userId, cardId }: CardOwner) {
  return and(
    eq(cardSchedules.cardId, cardId),
    eq(cardSchedules.userId, userId),
  );
}

export async function lockCard(tx: Transaction, owner: CardOwner) {
  const [found] = await tx
    .select({
      method: visibleCards.method,
      version: visibleCards.version,
      schedule: cardSchedules,
    })
    .from(cardSchedules)
    .innerJoin(visibleCards, eq(visibleCards.id, cardSchedules.cardId))
    .where(ownedSchedule(owner))
    .for("update", { of: cardSchedules });
  if (!found) throw new NotFoundError("There is no such card");
  return found;
}
