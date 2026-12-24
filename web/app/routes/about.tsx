import type { Route } from "./+types/about";
import { PageHeader } from "../components/PageHeader";
import workshop1200 from "../assets/workshop-1200.webp";
import workshop640 from "../assets/workshop-640.webp";
import { getPage } from "../lib/content.server";
import { seo } from "../lib/seo";

export async function loader() {
  return { page: await getPage("about") };
}

export function meta({ data }: Route.MetaArgs) {
  return seo({ title: data?.page.title, description: data?.page.intro ?? "", path: "/o-nas/" });
}

export default function About({ loaderData }: Route.ComponentProps) {
  const { page } = loaderData;
  return (
    <>
      <PageHeader title={page.title} intro={page.intro} />
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <div className="prose-site" dangerouslySetInnerHTML={{ __html: page.bodyHtml }} />
          <img
            src={workshop1200}
            srcSet={`${workshop640} 640w, ${workshop1200} 1200w`}
            sizes="(min-width: 1200px) 566px, (min-width: 1024px) 50vw, 100vw"
            alt="Svetla delavnica z vozili na dvigalih"
            className="aspect-16/10 w-full rounded-md object-cover brightness-85 grayscale-40"
          />
        </div>
      </div>
    </>
  );
}
