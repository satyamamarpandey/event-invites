import { Link, NavLink, useLocation } from "react-router-dom";
import { useEffect, useState, type ReactNode } from "react";
import { signIn, signOut, useMe } from "@/lib/api";
import { OCCASIONS } from "@shared/model";
import { BrandMark } from "@/components/site/icons";
import SuggestOccasionModal from "@/components/site/SuggestOccasionModal";

export function SiteHeader() {
  const { me } = useMe();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className={`site-header no-print ${scrolled ? "is-scrolled" : ""} ${open ? "is-open" : ""}`}>
      <Link to="/" className="brand" aria-label="Event Invites home"><BrandMark /> <span>Event Invites</span></Link>
      <nav className="site-nav" aria-label="Main">
        <NavLink to="/templates" className="nav-link">Templates</NavLink>
        <NavLink to="/custom-design" className="nav-link hide-sm">Custom Design</NavLink>
        <Link to="/#occasions" className="nav-link hide-sm">Occasions</Link>
        <Link to="/#features" className="nav-link hide-md">Features</Link>
        <Link to="/#pricing" className="nav-link hide-sm">Pricing</Link>
        {me?.user ? (
          <>
            <NavLink to="/dashboard" className="nav-link">My invites</NavLink>
            <button className="link-btn nav-link hide-sm" onClick={signOut}>Sign out</button>
          </>
        ) : (
          <button className="btn btn-sm" onClick={() => signIn("/dashboard")}>Sign in</button>
        )}
        <button className="nav-toggle" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)}><i /><i /></button>
      </nav>
      <div className="nav-sheet" hidden={!open}>
        <Link to="/templates">All templates</Link>
        <Link to="/custom-design">Custom Design</Link>
        {me?.user && <Link to="/dashboard">My invites</Link>}
        {me?.user && <Link to="/my-designs">My Custom Designs</Link>}
        {me?.user?.isAdmin && <Link to="/admin/custom-designs">Design requests</Link>}
        <Link to="/#occasions">Choose an occasion</Link>
        <Link to="/#features">Features</Link>
        <Link to="/#how">How it works</Link>
        <Link to="/#pricing">Pricing</Link>
        <Link to="/#faq">Questions</Link>
        {me?.user ? <button className="link-btn" onClick={signOut}>Sign out</button> : <button className="link-btn" onClick={() => signIn("/dashboard")}>Sign in</button>}
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { me } = useMe();
  const email = me?.supportEmail || "contact@brandsap.com";
  return (
    <footer className="site-footer no-print">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="brand"><BrandMark /> <span>Event Invites</span></Link>
          <p>Interactive invitations for weddings and every celebration, for India, the US, the UK and everywhere in between.</p>
        </div>
        <nav aria-label="Occasions">
          <h4>Occasions</h4>
          {OCCASIONS.slice(0, 5).map((o) => <Link key={o.id} to={`/templates/${o.id}`}>{o.label}</Link>)}
        </nav>
        <nav aria-label="More occasions">
          <h4 aria-hidden>&nbsp;</h4>
          {OCCASIONS.slice(5).map((o) => <Link key={o.id} to={`/templates/${o.id}`}>{o.label}</Link>)}
        </nav>
        <nav aria-label="Company">
          <h4>Event Invites</h4>
          <Link to="/templates">Templates</Link>
          <Link to="/custom-design">Custom Design</Link>
          {me?.user?.isAdmin && <Link to="/admin/custom-designs">Design requests</Link>}
          <Link to="/#pricing">Pricing</Link>
          <Link to="/legal/terms">Terms</Link>
          <Link to="/legal/privacy">Privacy</Link>
          <Link to="/legal/refunds">Refunds</Link>
          <Link to="/contact">Contact</Link>
          <a href={`mailto:${email}`}>{email}</a>
        </nav>
      </div>
      <p className="tiny footer-legal">© {new Date().getFullYear()} Event Invites. Payments secured by Razorpay. Your photos stay in your own Google Drive.</p>
    </footer>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
      <SuggestOccasionModal />
    </>
  );
}

export function GoogleButton({ next = "/dashboard", label = "Continue with Google" }: { next?: string; label?: string }) {
  return (
    <button className="btn btn-google" onClick={() => signIn(next)}>
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {label}
    </button>
  );
}
