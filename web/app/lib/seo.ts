/** The address the site will live at; canonical links use it, never *.web.app. */
export const SITE_URL = "https://avtoservispaler.si";

const SITE_NAME = "Avtodiagnostika Paler";

/** Title, description and canonical link for a page's meta(). The home page has no title. */
export function seo(page: { title?: string; description: string; path: string }) {
  return [
    {
      title: page.title
        ? `${page.title} | ${SITE_NAME}`
        : `${SITE_NAME} | Avtomehanična delavnica, Murska Sobota`,
    },
    { name: "description", content: page.description },
    { tagName: "link", rel: "canonical", href: `${SITE_URL}${page.path}` },
  ];
}
