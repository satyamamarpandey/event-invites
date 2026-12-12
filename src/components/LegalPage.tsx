import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="page page-narrow prose">
        <h1>{title}</h1>
        <p className="tiny muted">Last updated: December 2026. Template text: have it reviewed for your business before launch.</p>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
