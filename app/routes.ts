import { index, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("healthz", "routes/health.ts"),
  route("api/auth/*", "routes/auth-api.ts"),
] satisfies RouteConfig;
