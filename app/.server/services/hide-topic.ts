import { changeTopic } from "./change-topic.ts";

export async function hideTopic(input: {
  userId: string;
  topicId: string;
  now: Date;
}): Promise<void> {
  const { userId, topicId, now } = input;
  await changeTopic({ userId, topicId, change: { hiddenAt: now } });
}
