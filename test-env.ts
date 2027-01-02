export const testEnv = {
  DATABASE_URL: "postgres://memory:memory@localhost:5433/memory_site_test",
  BETTER_AUTH_SECRET: "only-used-by-tests-and-never-by-a-real-site",
  BETTER_AUTH_URL: "http://localhost:5173",
  SMTP_URL: "smtp://localhost:1025",
  OWNER_NAME: "Sam Owner",
  CONTACT_EMAIL: "owner@example.com",
  EMAIL_FROM: "Memory site <no-reply@example.com>",
};
