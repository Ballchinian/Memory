CREATE TABLE "emailed_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"sent_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "emailed_codes_email_sent_at_index" ON "emailed_codes" USING btree ("email","sent_at");--> statement-breakpoint
CREATE INDEX "emailed_codes_sent_at_index" ON "emailed_codes" USING btree ("sent_at");