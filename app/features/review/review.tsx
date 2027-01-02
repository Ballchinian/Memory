import { FormError, type FormErrors } from "@ethannewiss/ui-react";
import { ButtonLink } from "@ethannewiss/ui-react/react-router";
import { Link } from "react-router";
import { PageHeading } from "~/components/page-heading";
import { Status } from "~/components/status";
import { AnswerStep } from "./answer-step";
import { CompareStep, type Comparison } from "./compare-step";
import { type NextDue, nextDueLabel } from "./next-due-label";
import type { ReviewCard } from "./review-types";

export type ReviewTurn =
  | { step: "answer"; errors: FormErrors }
  | ({ step: "compare" } & Comparison)
  | { step: "saved"; cardId: string; reviewId: string; nextDue: NextDue }
  | { step: "changed-elsewhere" };

type ReviewProps = {
  nextCard: ReviewCard | undefined;
  turn: ReviewTurn | undefined;
};

export function Review({ nextCard, turn }: ReviewProps) {
  const isComparing = turn?.step === "compare";
  const card = isComparing ? turn.card : nextCard;

  return (
    <>
      <PageHeading isQuiet={card !== undefined}>
        {card ? `Review: ${card.topicName}` : "Review"}
      </PageHeading>
      <Status>{turn?.step === "saved" && <SavedMessage {...turn} />}</Status>
      {turn?.step === "saved" && (
        <p>
          <Link to={`/cards/${turn.cardId}/edit?from=review`}>
            Edit that card
          </Link>
        </p>
      )}
      <FormError>
        {turn?.step === "changed-elsewhere" &&
          "That card was reviewed or changed in another tab, so nothing was saved here."}
      </FormError>
      {isComparing && <CompareStep {...turn} />}
      {!isComparing && nextCard && (
        <AnswerStep
          card={nextCard}
          errors={turn?.step === "answer" ? turn.errors : undefined}
          key={`${nextCard.cardId} ${nextCard.revision}`}
        />
      )}
      {!card && <NothingLeft />}
    </>
  );
}

function SavedMessage(props: { reviewId: string; nextDue: NextDue }) {
  return (
    <span key={props.reviewId}>
      Saved. That card is next due {nextDueLabel(props.nextDue)}.
    </span>
  );
}

function NothingLeft() {
  return (
    <>
      <p>Nothing is left to review right now.</p>
      <ButtonLink to="/today">Back to Today</ButtonLink>
    </>
  );
}
