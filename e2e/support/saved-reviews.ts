import { queryDatabase } from "./test-database.ts";

type SavedReview = { question: string; rating: string; response: unknown };

/** Every review kept for a person, with the question as it was answered. */
export function savedReviews(email: string): Promise<SavedReview[]> {
  return queryDatabase<SavedReview>(
    `SELECT card_versions.content->>'question' AS question, rating, response
     FROM reviews
     JOIN card_versions ON card_versions.user_id = reviews.user_id
       AND card_versions.card_id = reviews.card_id
       AND card_versions.version = reviews.card_version
     JOIN "user" ON "user".id = reviews.user_id
     WHERE "user".email = $1
     ORDER BY question, reviewed_at`,
    [email],
  );
}
