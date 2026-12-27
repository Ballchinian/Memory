import type { ComponentType } from "react";
import { TextField } from "~/components/text-field";
import type { PracticeMethodId } from "~/domain/practice/methods";

type CardFieldsProps = { autoFocus: boolean };

export const cardFields: Record<
  PracticeMethodId,
  ComponentType<CardFieldsProps>
> = { recall: RecallFields };

function RecallFields({ autoFocus }: CardFieldsProps) {
  return (
    <>
      <TextField
        autoFocus={autoFocus}
        label="Question"
        multiline
        name="question"
      />
      <TextField
        description="Write it in your own words."
        label="Your answer"
        multiline
        name="answer"
      />
    </>
  );
}
