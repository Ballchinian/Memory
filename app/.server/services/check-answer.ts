import { and, eq } from "drizzle-orm";
import { markAnswer } from "../../domain/practice/mark-answer.ts";
import type { Marking } from "../../domain/practice/practice-method.ts";
import { db } from "../db/client.ts";
import { cards } from "../db/schema/index.ts";
import { NotFoundError } from "./errors.ts";

export async function checkAnswer(input: {
  userId: string;
  cardId: string;
  response: unknown;
}): Promise<Marking> {
  const { userId, cardId, response } = input;
  const [card] = await db
    .select({ method: cards.method, content: cards.content })
    .from(cards)
    .where(and(eq(cards.id, cardId), eq(cards.userId, userId)));
  if (!card) throw new NotFoundError("There is no such card");
  return markAnswer({ ...card, response });
}
