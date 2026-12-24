import { Link } from "react-router";

import type { NewsTeaser } from "../lib/content.server";

export function NewsList({ news, heading: Heading }: { news: NewsTeaser[]; heading: "h2" | "h3" }) {
  return (
    <ul>
      {news.map((item) => (
        <li
          key={item.slug}
          className="flex flex-col gap-x-10 gap-y-2 border-b border-line py-7 sm:flex-row"
        >
          <time
            dateTime={item.isoDate}
            className="shrink-0 pt-1 font-mono text-[15px] text-faint sm:w-40"
          >
            {item.date}
          </time>
          <div className="min-w-0">
            <Heading className="text-2xl leading-snug font-semibold">
              <Link
                to={`/novice/${item.slug}/`}
                className="text-white decoration-accent decoration-2 underline-offset-4 hover:underline"
              >
                {item.title}
              </Link>
            </Heading>
            <p className="mt-1.5 text-muted">{item.excerpt}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
