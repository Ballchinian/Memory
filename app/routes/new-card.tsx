import { data } from "react-router";
import { currentTime } from "~/.server/clock";
import { catchFormErrors } from "~/.server/form-errors";
import { orPageNotFound, readId } from "~/.server/not-found";
import { readFields } from "~/.server/read-fields";
import { createCard } from "~/.server/services/create-card";
import { getTopic } from "~/.server/services/get-topic";
import { signedInUser } from "~/.server/signed-in";
import { PageHeading } from "~/components/page-heading";
import { NewCard } from "~/features/cards/new-card";
import type { Route } from "./+types/new-card";

const method = "recall";

export async function loader({ params, context }: Route.LoaderArgs) {
  const { id, name } = await orPageNotFound(
    getTopic({
      userId: signedInUser(context),
      topicId: readId(params.topicId),
    }),
  );
  return { topic: { id, name } };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const content = await readFields(request);
  const result = await catchFormErrors(() =>
    orPageNotFound(
      createCard({
        userId: signedInUser(context),
        topicId: readId(params.topicId),
        method,
        content,
        now: currentTime(request),
      }),
    ),
  );
  return result.errors
    ? data({ errors: result.errors }, { status: 400 })
    : data({ savedCardId: result.saved.id });
}

export default function NewCardPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <>
      <PageHeading>Write a card</PageHeading>
      <NewCard {...actionData} method={method} topic={loaderData.topic} />
    </>
  );
}
