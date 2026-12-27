import { currentTime } from "~/.server/clock";
import { listDueCards } from "~/.server/services/list-due-cards";
import { listTopics } from "~/.server/services/list-topics";
import { signedInUser } from "~/.server/signed-in";
import { PageHeading } from "~/components/page-heading";
import { DueToday } from "~/features/today/due-today";
import type { Route } from "./+types/today";

export async function loader({ request, context }: Route.LoaderArgs) {
  const userId = signedInUser(context);
  const [dueCards, topics] = await Promise.all([
    listDueCards({ userId, now: currentTime(request) }),
    listTopics({ userId }),
  ]);
  return { dueCount: dueCards.length, hasTopics: topics.length > 0 };
}

export default function Today({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <PageHeading>Today</PageHeading>
      <DueToday {...loaderData} />
    </>
  );
}
