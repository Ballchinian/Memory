import type { z } from "zod";

export type Marking = { attempt: string | null; savedAnswer: string };

export type PracticeMethod<
  Content extends z.ZodType,
  Response extends z.ZodType,
> = {
  content: Content;
  response: Response;
  mark(content: z.infer<Content>, response: z.infer<Response> | null): Marking;
};
