import { and, eq, lt } from "drizzle-orm";
import { db } from "../db/client.ts";
import { user } from "../db/schema/index.ts";
import { dayBefore } from "./code-allowance.ts";

export async function startSignUp(input: {
  email: string;
  now: Date;
}): Promise<void> {
  const { email, now } = input;
  await db
    .insert(user)
    .values({ email, name: "", createdAt: now, updatedAt: now })
    .onConflictDoUpdate({
      target: user.email,
      set: { updatedAt: now },
      setWhere: eq(user.emailVerified, false),
    });
  await db
    .delete(user)
    .where(
      and(eq(user.emailVerified, false), lt(user.updatedAt, dayBefore(now))),
    );
}
