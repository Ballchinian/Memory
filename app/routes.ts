import {
  index,
  layout,
  type RouteConfig,
  route,
} from "@react-router/dev/routes";

export default [
  index("routes/home.ts"),
  layout("routes/signed-out.tsx", [
    route("sign-up", "routes/sign-up.tsx"),
    route("sign-in", "routes/sign-in.tsx"),
    route("reset-password", "routes/reset-password.tsx"),
  ]),
  layout("routes/signed-in.tsx", [
    layout("routes/main-pages.tsx", [
      route("today", "routes/today.tsx"),
      route("topics", "routes/topics.tsx"),
      route("topics/:topicId", "routes/topic.tsx"),
      route("topics/:topicId/edit", "routes/edit-topic.tsx"),
      route("topics/:topicId/cards/new", "routes/new-card.tsx"),
      route("cards/:cardId/edit", "routes/edit-card.tsx"),
      route("settings", "routes/settings.tsx"),
      route("settings/delete-account", "routes/delete-account.tsx"),
    ]),
    route("review", "routes/review.tsx"),
  ]),
  route("privacy", "routes/privacy.tsx"),
  route("sign-out", "routes/sign-out.ts"),
  route("healthz", "routes/health.ts"),
  route("api/auth/*", "routes/auth-api.ts"),
] satisfies RouteConfig;
