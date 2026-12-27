import {
  type UserSettings,
  userSettingsSchema,
} from "../../domain/settings.ts";
import { db } from "../db/client.ts";
import { userSettings } from "../db/schema/index.ts";

export async function updateSettings(input: {
  userId: string;
  settings: unknown;
}): Promise<UserSettings> {
  const settings = userSettingsSchema.parse(input.settings);
  await db
    .insert(userSettings)
    .values({ userId: input.userId, ...settings })
    .onConflictDoUpdate({ target: userSettings.userId, set: settings });
  return settings;
}
