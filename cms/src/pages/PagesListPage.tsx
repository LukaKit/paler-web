import { Link } from "react-router";

import { PageTitle } from "../components/ui";
import { PAGES } from "../site-pages";

export function PagesListPage() {
  return (
    <div className="max-w-4xl">
      <PageTitle>Strani</PageTitle>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
        {PAGES.map((page) => (
          <li key={page.id}>
            <Link
              to={`/strani/${page.id}`}
              className="block px-4 py-4 -outline-offset-4 hover:bg-ground"
            >
              <span className="font-medium">{page.label}</span>
              <span className="block text-muted">{page.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
