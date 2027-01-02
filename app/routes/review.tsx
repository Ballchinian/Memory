import { randomUUID } from "node:crypto";
import { data, Link } from "react-router";
import { z } from "zod";
import { currentTime } from "~/.server/clock";
import { catchFormErrors } from "~/.server/form-errors";
import { readFields } from "~/.server/read-fields";
import { checkAnswer } from "~/.server/services/check-answer";
import { NotFoundError, StaleReviewError } from "~/.server/services/errors";
import { getSettings } from "~/.server/services/get-settings";
import { listDueCards } from "~/.server/services/list-due-cards";
import { recordReview } from "~/.server/services/record-review";
import { signedInUser } from "~/.server/signed-in";
import { PageShell } from "~/components/page-shell";
import { ratings } from "~/domain/scheduling/scheduler";
import { Review, type ReviewTurn } from "~/features/review/review";
import type { Route } from "./+types/review";

type Sent = { userId: string; now: Date; fields: Record<string, string> };

const longestDuration = 2 ** 31 - 1;
const shownCard = z.object({
  cardId: z.uuid(),
  revision: z.coerce.number<string>().int(),
  durationMs: z.coerce
    .number<string>()
    .int()
    .nonnegative()
    .transform((duration) => Math.min(duration, longestDuration)),
});
const ratedCard = shownCard.extend({
  reviewId: z.uuid(),
  rating: z.enum(ratings),
  isSkipped: z.stringbool(),
});

export async function loader({ request, context }: Route.LoaderArgs) {
  const [nextCard] = await listDueCards({
    userId: signedInUser(context),
    now: currentTime(request),
  });
  return { nextCard };
}

export async function action({ request, context }: Route.ActionArgs) {
  const fields = await readFields(request);
  const sent = {
    userId: signedInUser(context),
    now: currentTime(request),
    fields,
  };
  const turn = await (fields.intent === "rate"
    ? saveRating(sent)
    : compareAnswer(sent));
  return data(turn, { status: turn.step === "answer" ? 400 : 200 });
}

async function compareAnswer(sent: Sent): Promise<ReviewTurn> {
  const { userId, now, fields } = sent;
  const { cardId, revision, durationMs } = shownCard.parse(fields);
  const card = (await listDueCards({ userId, now })).find(
    (due) => due.cardId === cardId && due.revision === revision,
  );
  if (!card) return { step: "changed-elsewhere" };

  const isSkipped = fields.intent === "skip";
  const response = isSkipped ? null : fields;
  const { errors, saved: marking } = await catchFormErrors(() =>
    checkAnswer({ userId, cardId, response }),
  );
  if (errors) return { step: "answer", errors };

  const { intent, ...typed } = fields;
  return {
    step: "compare",
    card,
    marking,
    review: {
      ...(isSkipped ? {} : typed),
      cardId,
      revision,
      durationMs,
      reviewId: randomUUID(),
      isSkipped: String(isSkipped),
    },
  };
}

async function saveRating({ userId, now, fields }: Sent): Promise<ReviewTurn> {
  const { isSkipped, ...rated } = ratedCard.parse(fields);
  const { timeZone } = await getSettings({ userId });
  try {
    const { dueAt, duePrecision } = await recordReview({
      ...rated,
      userId,
      now,
      response: isSkipped ? null : fields,
    });
    const nextDue = { dueAt, duePrecision, now, timeZone };
    const { cardId, reviewId } = rated;
    return { step: "saved", cardId, reviewId, nextDue };
  } catch (error) {
    if (error instanceof StaleReviewError || error instanceof NotFoundError) {
      return { step: "changed-elsewhere" };
    }
    throw error;
  }
}

export default function ReviewPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <PageShell navigation={<Link to="/today">Stop reviewing</Link>}>
      <Review nextCard={loaderData.nextCard} turn={actionData} />
    </PageShell>
  );
}
