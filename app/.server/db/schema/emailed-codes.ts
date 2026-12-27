import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const emailedCodes = pgTable(
  "emailed_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull(),
  },
  (table) => [index().on(table.email, table.sentAt), index().on(table.sentAt)],
);
