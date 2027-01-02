import { and, asc, eq, lt } from "drizzle-orm";
import type { PracticeMethodId } from "../../domain/practice/methods.ts";
import { readQuestion } from "../../domain/practice/read-question.ts";
import { endOfToday, isDue } from "../../domain/scheduling/today.ts";
import { db } from "../db/client.ts";
import { cardSchedules, visibleCards } from "../db/schema/index.ts";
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
    .select({
      cardId: visibleCards.id,
      topicName: visibleCards.topicName,
      method: visibleCards.method,
      content: visibleCards.content,
      schedule: cardSchedules,
    })
    .from(cardSchedules)
    .innerJoin(visibleCards, eq(visibleCards.id, cardSchedules.cardId))
    .where(
      and(
        eq(cardSchedules.userId, userId),
        lt(cardSchedules.dueAt, endOfToday({ now, timeZone })),
      ),
    )
    .orderBy(asc(cardSchedules.dueAt), asc(cardSchedules.cardId));

  return dueByTonight
    .filter(({ schedule }) => isDue({ schedule, now, timeZone }))
    .map(({ schedule, cardId, topicName, method, content }) => ({
      cardId,
      topicName,
      method,
      question: readQuestion({ method, content }),
      revision: schedule.revision,
    }));
}
