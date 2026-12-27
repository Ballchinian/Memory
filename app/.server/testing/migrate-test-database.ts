import { testEnv } from "../../../test-env.ts";
import { migrateDatabase } from "../db/migrate-database.ts";

export default () => migrateDatabase(testEnv.DATABASE_URL);
