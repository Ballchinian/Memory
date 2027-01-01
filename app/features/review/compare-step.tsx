import { SubmitButton } from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";
import { type KeyboardEvent, useEffect, useRef } from "react";
import type { Marking } from "~/domain/practice/practice-method";
import { HiddenFields } from "./hidden-fields";
import { Question } from "./question";
import { RatingButtons } from "./rating-buttons";
import type { ReviewCard } from "./review-types";
import "./compare-step.css";

export type Comparison = {
  card: ReviewCard;
  marking: Marking;
  review: Record<string, string | number>;
};

export function CompareStep({ card, marking, review }: Comparison) {
  const region = useRef<HTMLElement>(null);
  const isSkipped = marking.attempt === null;

  useEffect(() => region.current?.focus(), []);

  return (
    <>
      <Question>{card.question}</Question>
      <section
        aria-label="Compare your answer"
        className="compare"
        onKeyDown={pressNumberedButton}
        ref={region}
        tabIndex={-1}
      >
        {!isSkipped && <Answer heading="Your answer">{marking.attempt}</Answer>}
        <Answer heading="Saved answer">{marking.savedAnswer}</Answer>
        <RouterForm>
          <HiddenFields values={review} />
          <input name="intent" type="hidden" value="rate" />
          {isSkipped ? (
            <SubmitButton name="rating" value="again">
              Continue
            </SubmitButton>
          ) : (
            <RatingButtons />
          )}
        </RouterForm>
      </section>
    </>
  );
}

function Answer(props: { heading: string; children: string | null }) {
  return (
    <div className="compare-answer">
      <h2>{props.heading}</h2>
      <p>{props.children}</p>
    </div>
  );
}

function pressNumberedButton(event: KeyboardEvent<HTMLElement>) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  event.currentTarget
    .querySelector<HTMLElement>(`[data-key="${CSS.escape(event.key)}"]`)
    ?.click();
}
