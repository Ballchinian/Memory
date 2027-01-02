import { TextField } from "@ethannewiss/ui-react";
import type { ComponentType } from "react";
import type { PracticeMethodId } from "~/domain/practice/methods";

type CardFieldsProps = {
  autoFocus?: boolean;
  values?: Record<string, string>;
};

export const cardFields: Record<
  PracticeMethodId,
  ComponentType<CardFieldsProps>
> = { recall: RecallFields };

function RecallFields({ autoFocus = false, values = {} }: CardFieldsProps) {
  return (
    <>
      <TextField
        autoFocus={autoFocus}
        defaultValue={values.question ?? ""}
        label="Question"
        multiline
        name="question"
      />
      <TextField
        defaultValue={values.answer ?? ""}
        description="Write it in your own words."
        label="Your answer"
        multiline
        name="answer"
      />
    </>
  );
}
