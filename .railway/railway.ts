import {
  defineRailway,
  github,
  postgres,
  preserve,
  project,
  service,
} from "railway/iac";

const domain = "memory.ethannewiss.com";
const port = 8080;
const region = "europe-west4-drams3a";

export default defineRailway(() => {
  const database = postgres("postgres", {
    region,
    volume: { region, backupSchedules: ["DAILY", "WEEKLY"] },
  });

  const site = service("site", {
    source: github("Ballchinian/Memory", { branch: "main", checkSuites: true }),
    build: "npm run build",
    preDeploy: "npm run db:migrate",
    start: "npm start",
    healthcheck: "/healthz",
    replicas: { [region]: 1 },
    domains: [{ domain, port }],
    env: {
      PORT: String(port),
      DATABASE_URL: database.env.DATABASE_URL,
      BETTER_AUTH_URL: `https://${domain}`,
      // biome-ignore lint/suspicious/noTemplateCurlyInString: Railway fills this in.
      BETTER_AUTH_SECRET: { generator: "${{secret(64)}}", isSealed: true },
      SMTP_URL: preserve(),
      EMAIL_FROM: `Memory site <no-reply@${domain}>`,
      OWNER_NAME: preserve(),
      CONTACT_EMAIL: preserve(),
    },
  });

  return project("memory-site", { resources: [database, site] });
});
