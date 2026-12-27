import { queryDatabase } from "./test-database.ts";

type SavedReview = { question: string; rating: string; response: unknown };

/** Every review kept for a person, in the order of the questions. */
export function savedReviews(email: string): Promise<SavedReview[]> {
  return queryDatabase<SavedReview>(
    `SELECT cards.content->>'question' AS question, rating, response
     FROM reviews
     JOIN cards ON cards.id = reviews.card_id
     JOIN "user" ON "user".id = reviews.user_id
     WHERE "user".email = $1
     ORDER BY question, reviewed_at`,
    [email],
  );
}
