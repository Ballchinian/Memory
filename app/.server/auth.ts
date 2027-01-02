import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { minPasswordLength } from "../domain/account.ts";
import { deleteAccount } from "./account/delete-account.ts";
import { db } from "./db/client.ts";
import * as schema from "./db/schema/index.ts";
import { emailedCodes } from "./emailed-codes/plugin.ts";
import { env } from "./env.ts";

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
  advanced: {
    database: { generateId: "uuid" },
    // Railway sets this itself and replaces any copy the visitor sends.
    ipAddress: { ipAddressHeaders: ["x-real-ip"] },
    // Waiting for an email to send would show which addresses have an account.
    backgroundTasks: { handler: () => {} },
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength,
    revokeSessionsOnPasswordReset: true,
  },
  disabledPaths: [
    "/sign-up/email",
    "/request-password-reset",
    "/reset-password",
  ],
  rateLimit: { storage: "database" },
  plugins: [emailedCodes, deleteAccount],
});
