import { z } from "zod";

export type FormErrors = {
  form?: string;
  fields?: Record<string, string[]>;
};

export function readFieldErrors(error: z.ZodError): FormErrors {
  const fields: Record<string, string[]> = {};
  for (const { path, message } of error.issues) {
    const field = String(path[0] ?? "");
    fields[field] = [...(fields[field] ?? []), message];
  }
  return { fields };
}

export async function catchFormErrors<T>(
  save: () => Promise<T>,
): Promise<
  { saved: T; errors?: never } | { errors: FormErrors; saved?: never }
> {
  try {
    return { saved: await save() };
  } catch (error) {
    if (error instanceof z.ZodError) return { errors: readFieldErrors(error) };
    throw error;
  }
}
