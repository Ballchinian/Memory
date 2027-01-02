import { data, redirect } from "react-router";
import { catchFormErrors } from "~/.server/form-errors";
import { readFields } from "~/.server/read-fields";
import { createTopic } from "~/.server/services/create-topic";
import { listTopics } from "~/.server/services/list-topics";
import { signedInUser } from "~/.server/signed-in";
import { PageHeading } from "~/components/page-heading";
import { TopicForm } from "~/features/topics/topic-form";
import { TopicList } from "~/features/topics/topic-list";
import type { Route } from "./+types/topics";

export async function loader({ context }: Route.LoaderArgs) {
  const topics = await listTopics({ userId: signedInUser(context) });
  return { topics: topics.map(({ id, name }) => ({ id, name })) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const { name = "" } = await readFields(request);
  const result = await catchFormErrors(() =>
    createTopic({ userId: signedInUser(context), name }),
  );
  return result.errors
    ? data({ errors: result.errors }, { status: 400 })
    : redirect(`/topics/${result.saved.id}`);
}

export default function Topics({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <>
      <PageHeading>Topics</PageHeading>
      <TopicList topics={loaderData.topics} />
      <TopicForm errors={actionData?.errors} submitLabel="Create topic" />
    </>
  );
}
