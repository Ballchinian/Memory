import {
  index,
  layout,
  type RouteConfig,
  route,
} from "@react-router/dev/routes";

export default [
  layout("routes/main-pages.tsx", [
    index("routes/home.tsx"),
    route("today", "routes/today.tsx"),
    route("topics", "routes/topics.tsx"),
    route("settings", "routes/settings.tsx"),
  ]),
  route("healthz", "routes/health.ts"),
  route("api/auth/*", "routes/auth-api.ts"),
] satisfies RouteConfig;
