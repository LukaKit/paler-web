import { Link } from "react-router";

export function meta() {
  return [{ title: "Stran ne obstaja" }, { name: "robots", content: "noindex" }];
}

export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold">Stran ne obstaja</h1>
      <p className="mt-4">Strani, ki jo iščete, ni mogoče najti.</p>
      <Link to="/" className="mt-6 inline-block font-semibold underline">
        Na domačo stran
      </Link>
    </section>
  );
}
