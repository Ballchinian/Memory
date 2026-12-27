import { data } from "react-router";
import { z } from "zod";
import { NotFoundError } from "./services/errors.ts";

function pageNotFound() {
  return data(null, { status: 404 });
}

export function readId(value: string): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw pageNotFound();
  return id.data;
}

export async function orPageNotFound<T>(found: Promise<T>): Promise<T> {
  try {
    return await found;
  } catch (error) {
    throw error instanceof NotFoundError ? pageNotFound() : error;
  }
}
