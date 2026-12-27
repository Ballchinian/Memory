import { sql } from "drizzle-orm";
import { db } from "./client.ts";

export async function checkConnection(): Promise<void> {
  await db.execute(sql`select 1`);
}
