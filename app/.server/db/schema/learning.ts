import { and, eq, isNull, sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  pgView,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { PracticeMethodId } from "../../../domain/practice/methods.ts";
import {
  type ReviewLog,
  ratings,
} from "../../../domain/scheduling/scheduler.ts";
import { user } from "./auth.ts";

const instant = (name: string) => timestamp(name, { withTimezone: true });
const ownerId = () =>
  uuid("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const topics = pgTable(
  "topics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: ownerId(),
    name: text("name").notNull(),
    createdAt: instant("created_at").defaultNow().notNull(),
    hiddenAt: instant("hidden_at"),
  },
  (table) => [unique().on(table.userId, table.id)],
);

export const cards = pgTable(
  "cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: ownerId(),
    topicId: uuid("topic_id").notNull(),
    method: text("method").$type<PracticeMethodId>().notNull(),
    version: integer("version").default(1).notNull(),
    createdAt: instant("created_at").defaultNow().notNull(),
    hiddenAt: instant("hidden_at"),
  },
  (table) => [
    unique().on(table.userId, table.id),
    index().on(table.userId, table.topicId),
    foreignKey({
      columns: [table.userId, table.topicId],
      foreignColumns: [topics.userId, topics.id],
    }).onDelete("cascade"),
  ],
);

export const cardVersions = pgTable(
  "card_versions",
  {
    userId: ownerId(),
    cardId: uuid("card_id").notNull(),
    version: integer("version").notNull(),
    content: jsonb("content").notNull(),
    createdAt: instant("created_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.cardId, table.version] }),
    foreignKey({
      columns: [table.userId, table.cardId],
      foreignColumns: [cards.userId, cards.id],
    }).onDelete("cascade"),
  ],
);

export const visibleTopics = pgView("visible_topics").as((query) =>
  query.select().from(topics).where(isNull(topics.hiddenAt)),
);

export const visibleCards = pgView("visible_cards").as((query) =>
  query
    .select({
      id: cards.id,
      userId: cards.userId,
      topicId: cards.topicId,
      topicName: sql<string>`${topics.name}`.as("topic_name"),
      method: cards.method,
      version: cards.version,
      content: cardVersions.content,
      createdAt: cards.createdAt,
    })
    .from(cards)
    .innerJoin(topics, eq(topics.id, cards.topicId))
    .innerJoin(
      cardVersions,
      and(
        eq(cardVersions.userId, cards.userId),
        eq(cardVersions.cardId, cards.id),
        eq(cardVersions.version, cards.version),
      ),
    )
    .where(and(isNull(cards.hiddenAt), isNull(topics.hiddenAt))),
);

export const cardSchedules = pgTable(
  "card_schedules",
  {
    cardId: uuid("card_id").primaryKey(),
    userId: ownerId(),
    dueAt: instant("due_at").notNull(),
    duePrecision: text("due_precision", { enum: ["time", "day"] }).notNull(),
    state: jsonb("state").notNull(),
    revision: integer("revision").default(0).notNull(),
  },
  (table) => [
    index().on(table.userId, table.dueAt),
    foreignKey({
      columns: [table.userId, table.cardId],
      foreignColumns: [cards.userId, cards.id],
    }).onDelete("cascade"),
    check(
      "card_schedules_due_precision",
      sql`${table.duePrecision} in ('time', 'day')`,
    ),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey(),
    userId: ownerId(),
    cardId: uuid("card_id").notNull(),
    cardVersion: integer("card_version").notNull(),
    reviewedAt: instant("reviewed_at").notNull(),
    response: jsonb("response"),
    rating: text("rating", { enum: ratings }).notNull(),
    durationMs: integer("duration_ms").notNull(),
    log: jsonb("log").$type<ReviewLog>().notNull(),
  },
  (table) => [
    index().on(table.userId, table.cardId, table.reviewedAt),
    foreignKey({
      columns: [table.userId, table.cardId],
      foreignColumns: [cards.userId, cards.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "reviews_card_version_fk",
      columns: [table.userId, table.cardId, table.cardVersion],
      foreignColumns: [
        cardVersions.userId,
        cardVersions.cardId,
        cardVersions.version,
      ],
    }).onDelete("cascade"),
    check(
      "reviews_rating",
      sql`${table.rating} in ('again', 'hard', 'good', 'easy')`,
    ),
    check(
      "reviews_no_answer_is_again",
      sql`${table.response} is not null or ${table.rating} = 'again'`,
    ),
    check("reviews_duration", sql`${table.durationMs} >= 0`),
  ],
);
