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
import { SiteHeader } from "./components/SiteHeader";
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
        <meta name="theme-color" content="#161819" />
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <Meta />
        <Links />
      </head>
      <body className="flex min-h-screen flex-col bg-ground font-sans text-[17px] leading-relaxed sm:text-lg text-ink antialiased">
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
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-accent focus:px-4 focus:py-2 focus:text-ground"
      >
        Skoči na vsebino
      </a>
      <SiteHeader />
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
