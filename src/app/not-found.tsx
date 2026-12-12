import Link from "next/link";
export default function NotFound() {
  return (
    <main className="page page-narrow center" style={{ paddingTop: 120 }}>
      <h1>Page not found</h1>
      <p className="muted">The link may be mistyped, or the invitation was removed.</p>
      <Link className="btn" href="/">Go home</Link>
    </main>
  );
}
