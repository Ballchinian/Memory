import { data, redirect } from "react-router";
import { currentTime } from "~/.server/clock";
import { catchFormErrors } from "~/.server/form-errors";
import { orPageNotFound, readId } from "~/.server/not-found";
import { readFields } from "~/.server/read-fields";
import { getCard } from "~/.server/services/get-card";
import { hideCard } from "~/.server/services/hide-card";
import { updateCard } from "~/.server/services/update-card";
import { signedInUser } from "~/.server/signed-in";
import { PageHeading } from "~/components/page-heading";
import { EditCard } from "~/features/cards/edit-card";
import type { Route } from "./+types/edit-card";

function isFromReview(request: Request) {
  return new URL(request.url).searchParams.get("from") === "review";
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const cardId = readId(params.cardId);
  const card = await orPageNotFound(
    getCard({ userId: signedInUser(context), cardId }),
  );
  return { card, isFromReview: isFromReview(request) };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const { intent, startAgain, ...content } = await readFields(request);
  const change = {
    userId: signedInUser(context),
    cardId: readId(params.cardId),
    now: currentTime(request),
  };
  const result = await catchFormErrors(() =>
    orPageNotFound(
      intent === "delete"
        ? hideCard(change)
        : updateCard({
            ...change,
            content,
            startAgain: startAgain !== undefined,
          }),
    ),
  );
  if (result.errors) {
    return data({ errors: result.errors }, { status: 400 });
  }
  return redirect(
    isFromReview(request) ? "/review" : `/topics/${result.saved.topicId}`,
  );
}

export default function EditCardPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <>
      <PageHeading>Edit card</PageHeading>
      <EditCard {...loaderData} errors={actionData?.errors} />
    </>
  );
}
