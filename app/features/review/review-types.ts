import type { PracticeMethodId } from "~/domain/practice/methods";

export type ReviewCard = {
  cardId: string;
  topicName: string;
  method: PracticeMethodId;
  question: string;
  revision: number;
};
