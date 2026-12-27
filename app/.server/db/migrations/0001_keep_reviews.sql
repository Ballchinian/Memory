CREATE FUNCTION refuse_review_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Reviews are kept as they were saved';
END;
$$;
--> statement-breakpoint
CREATE FUNCTION refuse_review_delete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM "user" WHERE id = OLD.user_id) THEN
    RAISE EXCEPTION 'Reviews are only deleted together with their user';
  END IF;
  RETURN OLD;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER reviews_refuse_update BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION refuse_review_change();
--> statement-breakpoint
CREATE TRIGGER reviews_refuse_delete BEFORE DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION refuse_review_delete();
--> statement-breakpoint
CREATE TRIGGER reviews_refuse_truncate BEFORE TRUNCATE ON reviews
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_review_change();
