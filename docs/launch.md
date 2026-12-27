# Launch checklist

The site is public at https://paler-web.web.app but hidden from search engines
(`X-Robots-Tag: noindex` in `firebase.json`), because the texts are drafts.

## Ready (2026-12-27)

- Titles, descriptions, canonical links and share previews (`web/app/lib/seo.ts`).
- Data for search engines: `AutoRepair` on the home and contact page (from Nastavitve),
  `NewsArticle` on news.
- `sitemap.xml`, written at every build (`web/scripts/sitemap.mjs`), and `robots.txt`.
- Icon (`web/public/favicon.*`) and share picture (`web/public/deljenje.jpg`, made from
  `docs/brand/share.html`; it uses a stock photo, see `docs/brand/photos.md`).

All of it uses the address https://avtoservispaler.si, so share previews show the picture only
once the site is on that domain.

## Before the launch

1. **Content** (workshop, in the staff app): no text with "OSNUTEK" or "(primer)", confirmed
   opening hours, email, map pin, own photos.
2. **Privacy policy** written or confirmed by the workshop.
3. **Domain.** Checked 2026-12-27: `avtoservispaler.si` is registered, on the name servers
   `ns6/ns7.si-shell.net`, with an empty web page. Its MX record points at the same server, so
   **ask whether anyone uses an email address on it**. Change only the web records (A/AAAA of
   the domain and `www`). MX points at `avtoservispaler.si` itself, so moving the A record would
   break email: first point MX at the mail server's own name.

## Launch, in this order

1. Remove `X-Robots-Tag` for `**` from `firebase.json` (keep it for `/pisarna/**`), merge.
2. Owner: Firebase console → Hosting → add `avtoservispaler.si` and `www` (redirecting to it),
   then set the DNS records it shows.
3. Owner: Authentication → Settings → Authorized domains → add `avtoservispaler.si`.
4. When the domain has its certificate: deploy, check the pages, the staff app's login and
   that `/pisarna/` still answers with `noindex`.
5. Owner: Google Search Console → add the domain, submit `https://avtoservispaler.si/sitemap.xml`.
6. Test: https://search.google.com/test/rich-results and
   https://developers.facebook.com/tools/debug/.
7. Google Business Profile for the workshop (opening hours, photos, website); for a local
   workshop it matters more than the site itself.
