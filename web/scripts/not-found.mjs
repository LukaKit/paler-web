// Firebase Hosting serves /404.html for unknown addresses. React Router prerenders the
// "/404" route to build/client/404/index.html; copy it to where Hosting looks.
import { copyFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const client = fileURLToPath(new URL("../build/client/", import.meta.url));
copyFileSync(`${client}404/index.html`, `${client}404.html`);
rmSync(`${client}404`, { recursive: true });
console.log("404.html written");

// Stand-in news page, built only when no news is published (NO_NEWS_SLUG in content.server.ts).
rmSync(`${client}novice/ni-novic`, { recursive: true, force: true });
rmSync(`${client}novice/ni-novic.data`, { force: true });
