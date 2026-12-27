import { type PracticeMethodId, practiceMethods } from "./methods";
import type { Marking } from "./practice-method";

export function markAnswer(input: {
  method: PracticeMethodId;
  content: unknown;
  response: unknown;
}): Marking {
  const method = practiceMethods[input.method];
  return method.mark(
    method.content.parse(input.content),
    method.response.parse(input.response),
  );
}
