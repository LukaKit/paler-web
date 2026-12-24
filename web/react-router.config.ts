import type { Config } from "@react-router/dev/config";

import { getNewsPaths } from "./app/lib/content.server";

export default {
  // Static site: every public route is prerendered to HTML at build time, no server
  // runtime. Firebase Hosting serves build/client (trailingSlash: true adds the slash).
  ssr: false,
  async prerender() {
    // Paths without the trailing slash (React Router writes …/index.html). News pages come
    // from Firestore; with no published news getNewsPaths still gives one stand-in path.
    return [
      "/",
      "/storitve",
      "/novice",
      ...(await getNewsPaths()),
      "/o-nas",
      "/kontakt",
      "/politika-zasebnosti",
      // Becomes build/client/404.html (scripts/not-found.mjs).
      "/404",
    ];
  },
} satisfies Config;
