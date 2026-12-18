/** A section that is not built yet (skeleton). */
export function PlaceholderPage({ title }: { title: string }) {
  return (
    <section>
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      <p className="mt-4 text-muted">Ta del aplikacije je v pripravi.</p>
    </section>
  );
}
