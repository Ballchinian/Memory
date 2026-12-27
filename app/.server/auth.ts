import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { defaultSettings, timeZoneSchema } from "../domain/settings.ts";
import { db } from "./db/client.ts";
import * as schema from "./db/schema/index.ts";
import { env } from "./env.ts";
import { updateSettings } from "./services/update-settings.ts";

export const minPasswordLength = 12;

const signUpTimeZoneSchema = timeZoneSchema.catch(defaultSettings.timeZone);

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
  advanced: { database: { generateId: "uuid" } },
  emailAndPassword: { enabled: true, minPasswordLength },
  rateLimit: { storage: "database" },
  databaseHooks: {
    user: {
      create: {
        after: async (user, context) => {
          const timeZone = signUpTimeZoneSchema.parse(context?.body?.timeZone);
          await updateSettings({
            userId: user.id,
            settings: { ...defaultSettings, timeZone },
          });
        },
      },
    },
  },
});
