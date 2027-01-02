import { and, eq } from "drizzle-orm";
import {
  type PracticeMethodId,
  practiceMethods,
} from "../../domain/practice/methods.ts";
import { db } from "../db/client.ts";
import { visibleCards } from "../db/schema/index.ts";
import { NotFoundError } from "./errors.ts";

export async function getCard(input: { userId: string; cardId: string }) {
  const [card] = await db
    .select({
      id: visibleCards.id,
      topicId: visibleCards.topicId,
      topicName: visibleCards.topicName,
      method: visibleCards.method,
      content: visibleCards.content,
    })
    .from(visibleCards)
    .where(
      and(
        eq(visibleCards.id, input.cardId),
        eq(visibleCards.userId, input.userId),
      ),
    );
  if (!card) throw new NotFoundError("There is no such card");
  return { ...card, content: readContent(card.method, card.content) };
}

function readContent(method: PracticeMethodId, content: unknown) {
  return practiceMethods[method].content.parse(content);
}
