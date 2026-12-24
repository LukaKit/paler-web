import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("storitve", "routes/services.tsx"),
  route("novice", "routes/news.tsx"),
  route("novice/:slug", "routes/news-item.tsx"),
  route("o-nas", "routes/about.tsx"),
  route("kontakt", "routes/contact.tsx"),
  route("politika-zasebnosti", "routes/privacy.tsx"),
  // Unknown addresses; also prerendered once and turned into 404.html.
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
