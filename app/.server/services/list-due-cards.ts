import { and, asc, eq, lt } from "drizzle-orm";
import {
  type PracticeMethodId,
  practiceMethods,
} from "../../domain/practice/methods.ts";
import { endOfToday, isDue } from "../../domain/scheduling/today.ts";
import { db } from "../db/client.ts";
import { cardSchedules, cards, topics } from "../db/schema/index.ts";
import { getSettings } from "./get-settings.ts";

export type DueCard = {
  cardId: string;
  topicName: string;
  method: PracticeMethodId;
  question: string;
  revision: number;
};

export async function listDueCards(input: {
  userId: string;
  now: Date;
}): Promise<DueCard[]> {
  const { userId, now } = input;
  const { timeZone } = await getSettings({ userId });

  const dueByTonight = await db
    .select({ schedule: cardSchedules, card: cards, topicName: topics.name })
    .from(cardSchedules)
    .innerJoin(cards, eq(cards.id, cardSchedules.cardId))
    .innerJoin(topics, eq(topics.id, cards.topicId))
    .where(
      and(
        eq(cardSchedules.userId, userId),
        lt(cardSchedules.dueAt, endOfToday({ now, timeZone })),
      ),
    )
    .orderBy(asc(cardSchedules.dueAt), asc(cardSchedules.cardId));

  return dueByTonight
    .filter(({ schedule }) => isDue({ schedule, now, timeZone }))
    .map(({ schedule, card, topicName }) => ({
      cardId: card.id,
      topicName,
      method: card.method,
      question: practiceMethods[card.method].content.parse(card.content)
        .question,
      revision: schedule.revision,
    }));
}
