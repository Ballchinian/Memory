import { changeTopic } from "./change-topic.ts";
import { type Topic, topicSchema } from "./create-topic.ts";

export async function renameTopic(input: {
  userId: string;
  topicId: string;
  name: string;
}): Promise<Topic> {
  const { userId, topicId } = input;
  const { name } = topicSchema.parse(input);
  return changeTopic({ userId, topicId, change: { name } });
}
