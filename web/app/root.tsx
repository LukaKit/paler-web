import {
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { SiteFooter } from "./components/SiteFooter";
import { getSite } from "./lib/content.server";

// Runs at build time for every prerendered page: business details for the header and footer.
export async function loader() {
  return { site: await getSite(), year: new Date().getFullYear() };
}

// The site data only changes with a new build, so navigating never needs to reload it.
export function shouldRevalidate() {
  return false;
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="flex min-h-screen flex-col bg-ground font-sans text-[17px] leading-relaxed text-ink antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <a
        href="#vsebina"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-4 focus:py-2"
      >
        Skoči na vsebino
      </a>
      <header className="border-b-4 border-accent bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="text-xl font-extrabold tracking-tight text-brand italic">
            {loaderData.site.name}
          </Link>
        </div>
      </header>
      <main id="vsebina" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter site={loaderData.site} year={loaderData.year} />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Napaka";
  let details = "Prišlo je do nepričakovane napake.";

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? "Stran ne obstaja" : `Napaka ${error.status}`;
    details =
      error.status === 404 ? "Strani, ki jo iščete, ni mogoče najti." : error.statusText || details;
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-4">{details}</p>
      <Link to="/" className="mt-6 inline-block font-semibold underline">
        Na domačo stran
      </Link>
    </main>
  );
}
