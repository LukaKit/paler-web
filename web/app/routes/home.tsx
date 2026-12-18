import type { Route } from "./+types/home";
import { getSite } from "../lib/content.server";

export async function loader() {
  return { site: await getSite() };
}

export function meta({ data }: Route.MetaArgs) {
  return [
    { title: `${data?.site.name ?? "Avtodiagnostika"} | ${data?.site.town ?? ""}` },
    { name: "description", content: "Avtomehanična delavnica. Spletna stran je v pripravi." },
  ];
}

// Skeleton home page: proves the build reads Firestore. The real page comes after the
// design directions (KICKOFF step 5).
export default function Home({ loaderData }: Route.ComponentProps) {
  const { site } = loaderData;
  return (
    <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight italic sm:text-5xl">{site.name}</h1>
      <p className="mt-2 text-muted">{site.legalName}</p>
      <p className="mt-8 max-w-prose">Spletna stran je v pripravi.</p>
      <p className="mt-4">
        Pokličite nas:{" "}
        <a href={site.phoneHref} className="font-semibold underline underline-offset-2">
          {site.phone}
        </a>
      </p>
    </section>
  );
}
