import { data, redirect } from "react-router";
import { currentTime } from "~/.server/clock";
import { catchFormErrors } from "~/.server/form-errors";
import { orPageNotFound, readId } from "~/.server/not-found";
import { readFields } from "~/.server/read-fields";
import { getTopic } from "~/.server/services/get-topic";
import { hideTopic } from "~/.server/services/hide-topic";
import { renameTopic } from "~/.server/services/rename-topic";
import { signedInUser } from "~/.server/signed-in";
import { PageHeading } from "~/components/page-heading";
import { EditTopic } from "~/features/topics/edit-topic";
import type { Route } from "./+types/edit-topic";

export async function loader({ params, context }: Route.LoaderArgs) {
  const topicId = readId(params.topicId);
  const { name, cards } = await orPageNotFound(
    getTopic({ userId: signedInUser(context), topicId }),
  );
  return { topic: { name, cardCount: cards.length } };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const { intent, name = "" } = await readFields(request);
  const topic = {
    userId: signedInUser(context),
    topicId: readId(params.topicId),
  };
  if (intent === "delete") {
    await orPageNotFound(hideTopic({ ...topic, now: currentTime(request) }));
    return redirect("/topics");
  }

  const { errors } = await catchFormErrors(() =>
    orPageNotFound(renameTopic({ ...topic, name })),
  );
  return errors
    ? data({ errors }, { status: 400 })
    : redirect(`/topics/${topic.topicId}`);
}

export default function EditTopicPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <>
      <PageHeading>Edit topic</PageHeading>
      <EditTopic errors={actionData?.errors} topic={loaderData.topic} />
    </>
  );
}
