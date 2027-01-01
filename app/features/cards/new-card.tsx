import { type FormErrors, SubmitButton } from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";
import { useState } from "react";
import { Link } from "react-router";
import { Status } from "~/components/status";
import type { PracticeMethodId } from "~/domain/practice/methods";
import { cardFields } from "./card-fields";

type NewCardProps = {
  topic: { id: string; name: string };
  method: PracticeMethodId;
  savedCardId?: string;
  errors?: FormErrors;
};

export function NewCard({ topic, method, savedCardId, errors }: NewCardProps) {
  const Fields = cardFields[method];
  const [lastSavedId, setLastSavedId] = useState(savedCardId);
  if (savedCardId && savedCardId !== lastSavedId) setLastSavedId(savedCardId);

  return (
    <>
      <p>
        For <Link to={`/topics/${topic.id}`}>{topic.name}</Link>
      </p>
      <Status>
        {savedCardId && (
          <span key={savedCardId}>Card saved. It's due now.</span>
        )}
      </Status>
      <RouterForm errors={errors} key={lastSavedId}>
        <Fields autoFocus={lastSavedId !== undefined} />
        <SubmitButton>Save card</SubmitButton>
      </RouterForm>
    </>
  );
}
