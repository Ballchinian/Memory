import { ButtonLink } from "@ethannewiss/ui-react/react-router";

type DueTodayProps = { dueCount: number; hasTopics: boolean };

export function DueToday({ dueCount, hasTopics }: DueTodayProps) {
  if (dueCount > 0) {
    return (
      <>
        <p>{dueCount === 1 ? "1 card is due" : `${dueCount} cards are due`}</p>
        <ButtonLink to="/review">Start review</ButtonLink>
      </>
    );
  }
  return (
    <>
      <p>Nothing is due right now.</p>
      {!hasTopics && (
        <ButtonLink to="/topics">Create your first topic</ButtonLink>
      )}
    </>
  );
}
