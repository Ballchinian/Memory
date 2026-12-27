import { z } from "zod";
import {
  defaultTargetRecall,
  schedulerSettingsSchema,
} from "./scheduling/scheduler.ts";

function isTimeZoneName(value: string): boolean {
  if (!/^[a-z]/i.test(value)) return false;
  try {
    return Boolean(new Intl.DateTimeFormat("en", { timeZone: value }));
  } catch {
    return false;
  }
}

export const timeZoneSchema = z
  .string()
  .refine(isTimeZoneName, "Choose a time zone from the list");

export const userSettingsSchema = schedulerSettingsSchema.extend({
  timeZone: timeZoneSchema,
});
export type UserSettings = z.infer<typeof userSettingsSchema>;

export const defaultSettings: UserSettings = {
  targetRecall: defaultTargetRecall,
  timeZone: "UTC",
};
