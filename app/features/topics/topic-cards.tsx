import { ButtonRow } from "@ethannewiss/ui-react";
import { ButtonLink } from "@ethannewiss/ui-react/react-router";
import { Link } from "react-router";
import { RuledList } from "~/components/ruled-list";
import "./topic-cards.css";

type TopicCardsProps = {
  topicId: string;
  cards: { id: string; question: string }[];
};

export function TopicCards({ topicId, cards }: TopicCardsProps) {
  return (
    <>
      <ButtonRow>
        <ButtonLink to={`/topics/${topicId}/cards/new`}>
          Write a card
        </ButtonLink>
        <ButtonLink to={`/topics/${topicId}/edit`} variant="secondary">
          Edit topic
        </ButtonLink>
      </ButtonRow>
      {cards.length === 0 ? (
        <p>This topic has no cards yet.</p>
      ) : (
        <RuledList>
          {cards.map(({ id, question }) => (
            <li className="topic-card" key={id}>
              <span>{question}</span>
              <Link aria-label={`Edit: ${question}`} to={`/cards/${id}/edit`}>
                Edit
              </Link>
            </li>
          ))}
        </RuledList>
      )}
    </>
  );
}
