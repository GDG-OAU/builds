import { Link } from "react-router";

export function NotFound() {
  return (
    <section className="wrap py-16 text-center sm:py-24">
      <span className="eyebrow">404</span>
      <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
        We couldn't find <span className="text-link">that page.</span>
      </h1>
      <p className="mt-3 text-base font-medium text-ink-muted sm:text-lg">The link may be old, or the page has moved.</p>
      <Link to="/" className="btn-quiet mt-8">
        Back to the home page
      </Link>
    </section>
  );
}
