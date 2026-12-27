import { migrateDatabase } from "../db/migrate-database.ts";
import { env } from "../env.ts";

await migrateDatabase(env.DATABASE_URL);
console.log("The database is up to date.");
