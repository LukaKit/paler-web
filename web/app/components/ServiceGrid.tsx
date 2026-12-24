import type { Service } from "@paler/shared";

export function ServiceGrid({
  services,
  heading: Heading,
}: {
  services: Service[];
  heading: "h2" | "h3";
}) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service, index) => (
        <li key={service.name} className="rounded-md border border-line bg-card p-6 sm:p-7">
          <p aria-hidden="true" className="flex items-center gap-3 font-mono text-sm text-faint">
            <span className="size-2.5 rounded-full bg-accent" />
            {String(index + 1).padStart(2, "0")}
          </p>
          <Heading className="mt-3 text-[22px] leading-snug font-semibold text-white">
            {service.name}
          </Heading>
          <p className="mt-2 text-[17px] text-muted">{service.text}</p>
        </li>
      ))}
    </ul>
  );
}
