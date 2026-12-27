import { Link } from "react-router";

import type { Route } from "./+types/news-item";
import { getNewsItem } from "../lib/content.server";
import { newsData, seo } from "../lib/seo";
import NotFound from "./not-found";

export async function loader({ params }: Route.LoaderArgs) {
  // Null for the stand-in page of a site without news (NO_NEWS_SLUG).
  return { item: await getNewsItem(params.slug) };
}

export function meta({ data }: Route.MetaArgs) {
  const item = data?.item;
  if (!item) return [{ title: "Stran ne obstaja" }, { name: "robots", content: "noindex" }];
  return seo({
    title: item.title,
    description: item.excerpt,
    path: `/novice/${item.slug}/`,
    published: item.isoDate,
    data: newsData(item),
  });
}

export default function NewsArticle({ loaderData }: Route.ComponentProps) {
  const { item } = loaderData;
  if (!item) return <NotFound />;
  return (
    <article className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16">
      <time dateTime={item.isoDate} className="font-mono text-[15px] text-faint">
        {item.date}
      </time>
      <h1 className="mt-3 max-w-4xl text-4xl leading-tight font-bold text-white sm:text-5xl">
        {item.title}
      </h1>
      <p className="mt-5 max-w-[44rem] text-xl text-muted">{item.excerpt}</p>
      <div
        className="prose-site mt-10 border-t border-line pt-8"
        dangerouslySetInnerHTML={{ __html: item.bodyHtml }}
      />
      <Link
        to="/novice/"
        className="mt-12 inline-block py-2 font-semibold text-accent underline-offset-4 hover:underline"
      >
        ← Vse novice
      </Link>
    </article>
  );
}
