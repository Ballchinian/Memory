import { type PracticeMethodId, practiceMethods } from "./methods.ts";
import type { Marking } from "./practice-method.ts";

export function markAnswer(input: {
  method: PracticeMethodId;
  content: unknown;
  response: unknown;
}): Marking {
  const method = practiceMethods[input.method];
  return method.mark(
    method.content.parse(input.content),
    input.response === null ? null : method.response.parse(input.response),
  );
}
