import { and, count, eq, gt, lte, sql } from "drizzle-orm";
import { db } from "../db/client.ts";
import { firstRow } from "../db/first-row.ts";
import { emailedCodes } from "../db/schema/index.ts";

const codesPerDay = 10;
const dayInMilliseconds = 86_400_000;

export function dayBefore(now: Date): Date {
  return new Date(now.getTime() - dayInMilliseconds);
}

export async function takeCodeAllowance(input: {
  email: string;
  now: Date;
}): Promise<boolean> {
  const { email, now } = input;
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${email}, 0))`,
    );
    const { sent } = firstRow(
      await tx
        .select({ sent: count() })
        .from(emailedCodes)
        .where(
          and(
            eq(emailedCodes.email, email),
            gt(emailedCodes.sentAt, dayBefore(now)),
          ),
        ),
    );
    if (sent >= codesPerDay) return false;
    await tx.insert(emailedCodes).values({ email, sentAt: now });
    return true;
  });
}

export async function forgetCodes({ email }: { email: string }): Promise<void> {
  await db.delete(emailedCodes).where(eq(emailedCodes.email, email));
}

export async function forgetOldCodes({ now }: { now: Date }): Promise<void> {
  await db.delete(emailedCodes).where(lte(emailedCodes.sentAt, dayBefore(now)));
}
