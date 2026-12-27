import { orPageNotFound, readId } from "~/.server/not-found";
import { getTopic } from "~/.server/services/get-topic";
import { signedInUser } from "~/.server/signed-in";
import { PageHeading } from "~/components/page-heading";
import { readQuestion } from "~/domain/practice/read-question";
import { TopicCards } from "~/features/topics/topic-cards";
import type { Route } from "./+types/topic";

export async function loader({ params, context }: Route.LoaderArgs) {
  const topicId = readId(params.topicId);
  const { name, cards } = await orPageNotFound(
    getTopic({ userId: signedInUser(context), topicId }),
  );
  return {
    topicId,
    name,
    cards: cards.map((card) => ({ id: card.id, question: readQuestion(card) })),
  };
}

export default function Topic({ loaderData }: Route.ComponentProps) {
  const { topicId, name, cards } = loaderData;
  return (
    <>
      <PageHeading>{name}</PageHeading>
      <TopicCards topicId={topicId} cards={cards} />
    </>
  );
}
