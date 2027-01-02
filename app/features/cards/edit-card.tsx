import { Checkbox, type FormErrors, SubmitButton } from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";
import { Link } from "react-router";
import { ConfirmDelete } from "~/components/confirm-delete";
import type { PracticeMethodId } from "~/domain/practice/methods";
import { cardFields } from "./card-fields";

type EditCardProps = {
  card: {
    topicId: string;
    topicName: string;
    method: PracticeMethodId;
    content: Record<string, string>;
  };
  isFromReview: boolean;
  errors: FormErrors | undefined;
};

export function EditCard({ card, isFromReview, errors }: EditCardProps) {
  const Fields = cardFields[card.method];
  return (
    <>
      {isFromReview ? (
        <p>
          <Link to="/review">Back to review</Link>
        </p>
      ) : (
        <p>
          In <Link to={`/topics/${card.topicId}`}>{card.topicName}</Link>
        </p>
      )}
      <RouterForm errors={errors}>
        <Fields values={card.content} />
        <Checkbox
          description="Tick this if there is something new to remember, such as a different answer. The card will be due now. For a typo or clearer wording, leave it unticked to keep the card's schedule."
          name="startAgain"
        >
          Start learning this card again
        </Checkbox>
        <SubmitButton>Save changes</SubmitButton>
      </RouterForm>
      <ConfirmDelete thing="card">
        <p>
          You won't be asked it again, and you can't bring it back. Your past
          reviews of it are kept.
        </p>
      </ConfirmDelete>
    </>
  );
}
