import type { Route } from "./+types/privacy";
import { PageHeader } from "../components/PageHeader";
import { getPage } from "../lib/content.server";
import { seo } from "../lib/seo";

export async function loader() {
  return { page: await getPage("privacy") };
}

export function meta({ data }: Route.MetaArgs) {
  return seo({
    title: data?.page.title,
    description: data?.page.intro ?? "",
    path: "/politika-zasebnosti/",
  });
}

export default function Privacy({ loaderData }: Route.ComponentProps) {
  const { page } = loaderData;
  return (
    <>
      <PageHeader title={page.title} intro={page.intro} />
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-20">
        <div className="prose-site" dangerouslySetInnerHTML={{ __html: page.bodyHtml }} />
      </div>
    </>
  );
}
