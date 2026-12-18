import { type RouteConfig, index, route } from "@react-router/dev/routes";

// Public pages come in step 6 (layout, services, news, about, contact, privacy).
export default [
  index("routes/home.tsx"),
  // Unknown addresses; also prerendered once and turned into 404.html.
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
