import Link from "next/link";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/brand";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div>
        <strong>{APP_NAME}</strong>
        <p>Interactive wedding invitations for couples in India, the US, the UK and everywhere in between.</p>
      </div>
      <nav>
        <Link href="/templates">Templates</Link>
        <Link href="/legal/terms">Terms</Link>
        <Link href="/legal/privacy">Privacy</Link>
        <Link href="/legal/refunds">Refunds</Link>
        <Link href="/contact">Contact</Link>
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      </nav>
      <p className="tiny">© {new Date().getFullYear()} {APP_NAME}. Payments secured by Razorpay.</p>
    </footer>
  );
}
