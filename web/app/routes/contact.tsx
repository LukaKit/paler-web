import type { Route } from "./+types/contact";
import { PageHeader } from "../components/PageHeader";
import { ContactDetails } from "../components/ContactDetails";
import { getPage, getSite } from "../lib/content.server";
import { businessData, seo } from "../lib/seo";

export async function loader() {
  return { page: await getPage("contact"), site: await getSite() };
}

export function meta({ data }: Route.MetaArgs) {
  return seo({
    title: data?.page.title,
    description: data?.page.intro ?? "",
    path: "/kontakt/",
    data: data && businessData(data.site),
  });
}

export default function Contact({ loaderData }: Route.ComponentProps) {
  const { page, site } = loaderData;
  return (
    <>
      <PageHeader title={page.title} intro={page.intro} />
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="sr-only">Naslov in delovni čas</h2>
        <ContactDetails site={site} />
        {page.bodyHtml ? (
          <div className="prose-site mt-14" dangerouslySetInnerHTML={{ __html: page.bodyHtml }} />
        ) : null}
      </div>
    </>
  );
}
