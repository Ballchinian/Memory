import type { FormErrors } from "@ethannewiss/ui-react";
import { ConfirmDelete } from "~/components/confirm-delete";
import { TopicForm } from "./topic-form";

type EditTopicProps = {
  topic: { name: string; cardCount: number };
  errors: FormErrors | undefined;
};

export function EditTopic({ topic, errors }: EditTopicProps) {
  return (
    <>
      <TopicForm errors={errors} name={topic.name} submitLabel="Save changes" />
      <ConfirmDelete thing="topic">
        <p>
          {cardsDeletedToo(topic.cardCount)}You can't bring it back. Your past
          reviews are kept.
        </p>
      </ConfirmDelete>
    </>
  );
}

function cardsDeletedToo(count: number) {
  if (count === 0) return "";
  return count === 1
    ? "Its 1 card will be deleted too. "
    : `Its ${count} cards will be deleted too. `;
}
