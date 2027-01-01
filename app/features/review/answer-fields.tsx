import { TextField } from "@ethannewiss/ui-react";
import type { ComponentType, KeyboardEvent } from "react";
import type { PracticeMethodId } from "~/domain/practice/methods";

type AnswerFieldsProps = { questionId: string };

export const answerFields: Record<
  PracticeMethodId,
  ComponentType<AnswerFieldsProps>
> = { recall: RecallAnswer };

function RecallAnswer({ questionId }: AnswerFieldsProps) {
  return (
    <TextField
      aria-describedby={questionId}
      autoComplete="off"
      autoFocus
      label="Your answer"
      multiline
      name="text"
      onKeyDown={sendOnEnter}
    />
  );
}

function sendOnEnter(event: KeyboardEvent) {
  if (event.key !== "Enter" || event.shiftKey) return;
  if (event.nativeEvent.isComposing) return;
  event.preventDefault();
  if (event.target instanceof HTMLTextAreaElement) {
    event.target.form?.requestSubmit();
  }
}
