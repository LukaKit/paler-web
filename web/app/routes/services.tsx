import type { Route } from "./+types/services";
import { PageHeader } from "../components/PageHeader";
import { ServiceGrid } from "../components/ServiceGrid";
import { getPage } from "../lib/content.server";
import { seo } from "../lib/seo";

export async function loader() {
  return { page: await getPage("services") };
}

export function meta({ data }: Route.MetaArgs) {
  return seo({ title: data?.page.title, description: data?.page.intro ?? "", path: "/storitve/" });
}

export default function Services({ loaderData }: Route.ComponentProps) {
  const { page } = loaderData;
  return (
    <>
      <PageHeader title={page.title} intro={page.intro} />
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-20">
        <ServiceGrid services={page.services} heading="h2" />
        {page.bodyHtml ? (
          <div className="prose-site mt-14" dangerouslySetInnerHTML={{ __html: page.bodyHtml }} />
        ) : null}
      </div>
    </>
  );
}
