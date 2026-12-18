// Firebase Hosting serves /404.html for unknown addresses. React Router prerenders the
// "/404" route to build/client/404/index.html; copy it to where Hosting looks.
import { copyFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const client = fileURLToPath(new URL("../build/client/", import.meta.url));
copyFileSync(`${client}404/index.html`, `${client}404.html`);
rmSync(`${client}404`, { recursive: true });
console.log("404.html written");
