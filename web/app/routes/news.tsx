import type { Route } from "./+types/news";
import { NewsList } from "../components/NewsList";
import { PageHeader } from "../components/PageHeader";
import { getNews } from "../lib/content.server";
import { seo } from "../lib/seo";

export async function loader() {
  return { news: await getNews() };
}

export function meta() {
  return seo({
    title: "Novice",
    description: "Novice in obvestila avtomehanične delavnice Avtodiagnostika v Murski Soboti.",
    path: "/novice/",
  });
}

export default function News({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <PageHeader title="Novice" />
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-12">
        {loaderData.news.length ? (
          <NewsList news={loaderData.news} heading="h2" />
        ) : (
          <p className="text-muted">Trenutno ni objavljenih novic.</p>
        )}
      </div>
    </>
  );
}
