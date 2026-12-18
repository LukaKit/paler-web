import type { Config } from "@react-router/dev/config";

export default {
  // Static site: every public route is prerendered to HTML at build time, no server
  // runtime. Firebase Hosting serves build/client (trailingSlash: true adds the slash).
  ssr: false,
  async prerender() {
    // Paths without the trailing slash (React Router writes …/index.html). Dynamic routes
    // (news) add their paths here from Firestore; an empty collection must give an empty
    // list, never a failing build.
    return [
      "/",
      // Becomes build/client/404.html (scripts/not-found.mjs).
      "/404",
    ];
  },
} satisfies Config;
