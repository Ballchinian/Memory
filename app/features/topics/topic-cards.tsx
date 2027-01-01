import { ButtonLink } from "@ethannewiss/ui-react/react-router";
import { RuledList } from "~/components/ruled-list";

type TopicCardsProps = {
  topicId: string;
  cards: { id: string; question: string }[];
};

export function TopicCards({ topicId, cards }: TopicCardsProps) {
  return (
    <>
      <ButtonLink to={`/topics/${topicId}/cards/new`}>Write a card</ButtonLink>
      {cards.length === 0 ? (
        <p>This topic has no cards yet.</p>
      ) : (
        <RuledList>
          {cards.map(({ id, question }) => (
            <li key={id}>{question}</li>
          ))}
        </RuledList>
      )}
    </>
  );
}
