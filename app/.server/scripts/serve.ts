// First, because packages read it while loading. Sign-in limits are off without it.
import "./use-production.ts";
import { fileURLToPath } from "node:url";
import { createRequestHandler } from "@react-router/express";
import compression from "compression";
import express from "express";
import type { ServerBuild } from "react-router";
import { env } from "../env.ts";

const buildFolder = new URL("../../../build/", import.meta.url);
const pages = fileURLToPath(new URL("client/", buildFolder));
const assets = fileURLToPath(new URL("client/assets/", buildFolder));
const build: ServerBuild = await import(
  new URL("server/index.js", buildFolder).href
);

const app = express();
app.disable("x-powered-by");
// The host ends HTTPS and passes requests on over HTTP. Without this, React Router refuses every form.
app.set("trust proxy", 1);
app.use(compression());
app.use("/assets", express.static(assets, { immutable: true, maxAge: "1y" }));
app.use(express.static(pages, { maxAge: "1h" }));
app.use(createRequestHandler({ build, mode: "production" }));

const server = app.listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`The site is running on port ${env.PORT}.`);
});

process.once("SIGTERM", () => server.close(() => process.exit()));
