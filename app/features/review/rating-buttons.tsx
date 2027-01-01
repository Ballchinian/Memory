import { SubmitButton } from "@ethannewiss/ui-react";
import { useId } from "react";
import { type Rating, ratings } from "~/domain/scheduling/scheduler";
import "./rating-buttons.css";

const labels: Record<Rating, string> = {
  again: "Again",
  hard: "Hard",
  good: "Good",
  easy: "Easy",
};

export function RatingButtons() {
  const headingId = useId();
  const helpId = useId();
  return (
    <fieldset
      aria-describedby={helpId}
      aria-labelledby={headingId}
      className="ratings"
    >
      <h3 id={headingId}>How well did you know it?</h3>
      <div className="rating-buttons">
        {ratings.map((rating, index) => (
          <SubmitButton
            data-key={index + 1}
            fullWidth
            key={rating}
            name="rating"
            value={rating}
            variant="secondary"
          >
            {labels[rating]}
          </SubmitButton>
        ))}
      </div>
      <p className="ratings-help" id={helpId}>
        Choose Again if you got it wrong. The keys 1 to 4 work too.
      </p>
    </fieldset>
  );
}
