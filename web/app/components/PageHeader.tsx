/** Title and intro at the top of every page except the home page. */
export function PageHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="border-b border-line bg-band">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="max-w-4xl text-4xl leading-tight font-bold text-white sm:text-5xl">
          {title}
        </h1>
        {intro ? <p className="mt-4 max-w-2xl text-muted sm:text-xl">{intro}</p> : null}
      </div>
    </div>
  );
}
