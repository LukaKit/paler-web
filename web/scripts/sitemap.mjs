// Runs after the prerender: lists every public page in build/client/sitemap.xml. News get their
// publication day as <lastmod>. The staff app is never listed, that would give its address away.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Must match SITE_URL in app/lib/seo.ts (seo.test.ts checks). */
const SITE_URL = "https://avtoservispaler.si";

const client = fileURLToPath(new URL("../build/client/", import.meta.url));

const urls = readdirSync(client, { recursive: true })
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => /(^|\/)index\.html$/.test(file) && !/^(pisarna|assets)\//.test(file))
  .sort()
  .flatMap((file) => {
    const html = readFileSync(client + file, "utf8");
    if (/<meta name="robots" content="noindex/.test(html)) return [];
    const day = html.match(/<meta property="article:published_time" content="([^"]+)"/)?.[1];
    const loc = `${SITE_URL}/${file.replace(/index\.html$/, "")}`;
    return [`  <url><loc>${loc}</loc>${day ? `<lastmod>${day}</lastmod>` : ""}</url>`];
  });

writeFileSync(
  `${client}sitemap.xml`,
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n"),
);
console.log(`sitemap.xml: ${urls.length} pages`);
