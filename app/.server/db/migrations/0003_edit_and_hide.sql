CREATE TABLE "card_versions" (
	"user_id" uuid NOT NULL,
	"card_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"content" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "card_versions_user_id_card_id_version_pk" PRIMARY KEY("user_id","card_id","version")
);
--> statement-breakpoint
ALTER TABLE "cards" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "cards" ADD COLUMN "hidden_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "card_version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "reviews" ALTER COLUMN "card_version" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "topics" ADD COLUMN "hidden_at" timestamp with time zone;--> statement-breakpoint
INSERT INTO "card_versions" ("user_id", "card_id", "version", "content", "created_at")
  SELECT "user_id", "id", "version", "content", "created_at" FROM "cards";--> statement-breakpoint
ALTER TABLE "card_versions" ADD CONSTRAINT "card_versions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "card_versions" ADD CONSTRAINT "card_versions_user_id_card_id_cards_user_id_id_fk" FOREIGN KEY ("user_id","card_id") REFERENCES "public"."cards"("user_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_card_version_fk" FOREIGN KEY ("user_id","card_id","card_version") REFERENCES "public"."card_versions"("user_id","card_id","version") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cards" DROP COLUMN "content";--> statement-breakpoint
CREATE VIEW "public"."visible_cards" AS (select "cards"."id", "cards"."user_id", "cards"."topic_id", "topics"."name" as "topic_name", "cards"."method", "cards"."version", "card_versions"."content", "cards"."created_at" from "cards" inner join "topics" on "topics"."id" = "cards"."topic_id" inner join "card_versions" on ("card_versions"."user_id" = "cards"."user_id" and "card_versions"."card_id" = "cards"."id" and "card_versions"."version" = "cards"."version") where ("cards"."hidden_at" is null and "topics"."hidden_at" is null));--> statement-breakpoint
CREATE VIEW "public"."visible_topics" AS (select "id", "user_id", "name", "created_at", "hidden_at" from "topics" where "topics"."hidden_at" is null);--> statement-breakpoint
ALTER FUNCTION refuse_review_change() RENAME TO refuse_change;
--> statement-breakpoint
ALTER FUNCTION refuse_review_delete() RENAME TO refuse_delete;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION refuse_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% are kept as they were saved', TG_TABLE_NAME;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION refuse_delete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM "user" WHERE id = OLD.user_id) THEN
    RAISE EXCEPTION '% are only deleted together with their user', TG_TABLE_NAME;
  END IF;
  RETURN OLD;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER card_versions_refuse_update BEFORE UPDATE ON card_versions
  FOR EACH ROW EXECUTE FUNCTION refuse_change();
--> statement-breakpoint
CREATE TRIGGER card_versions_refuse_delete BEFORE DELETE ON card_versions
  FOR EACH ROW EXECUTE FUNCTION refuse_delete();
--> statement-breakpoint
CREATE TRIGGER card_versions_refuse_truncate BEFORE TRUNCATE ON card_versions
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_change();
