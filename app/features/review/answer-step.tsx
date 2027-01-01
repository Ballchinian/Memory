import { type FormErrors, SubmitButton } from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";
import { useEffect, useId, useRef } from "react";
import { answerFields } from "./answer-fields";
import { HiddenFields } from "./hidden-fields";
import { Question } from "./question";
import type { ReviewCard } from "./review-types";
import "./review-buttons.css";

type AnswerStepProps = { card: ReviewCard; errors: FormErrors | undefined };

export function AnswerStep({ card, errors }: AnswerStepProps) {
  const questionId = useId();
  const shownAt = useRef(0);
  const AnswerFields = answerFields[card.method];

  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  function addDuration(fields: FormData) {
    const duration = Math.round(performance.now() - shownAt.current);
    fields.set("durationMs", String(duration));
  }

  return (
    <>
      <Question id={questionId}>{card.question}</Question>
      <RouterForm errors={errors} onSend={addDuration}>
        <HiddenFields
          values={{ cardId: card.cardId, revision: card.revision }}
        />
        <AnswerFields questionId={questionId} />
        <div className="review-buttons">
          <SubmitButton name="intent" value="answer">
            Check answer
          </SubmitButton>
          <SubmitButton name="intent" value="skip" variant="secondary">
            I don't know
          </SubmitButton>
        </div>
      </RouterForm>
    </>
  );
}
