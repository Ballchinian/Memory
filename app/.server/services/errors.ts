export class NotFoundError extends Error {
  override name = "NotFoundError";
}

export class StaleReviewError extends Error {
  override name = "StaleReviewError";
}
