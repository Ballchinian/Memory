import { eq } from "drizzle-orm";
import { defaultSettings, type UserSettings } from "../../domain/settings.ts";
import { db } from "../db/client.ts";
import { userSettings } from "../db/schema/index.ts";

export async function getSettings(input: {
  userId: string;
}): Promise<UserSettings> {
  const [saved] = await db
    .select({
      targetRecall: userSettings.targetRecall,
      timeZone: userSettings.timeZone,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, input.userId));
  return saved ?? defaultSettings;
}
