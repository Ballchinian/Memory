import { z } from "zod";

const textFields = z.record(z.string(), z.string());

export async function readFields(
  request: Request,
): Promise<Record<string, string>> {
  return textFields.parse(Object.fromEntries(await request.formData()));
}
