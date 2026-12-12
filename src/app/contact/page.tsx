import LegalPage from "@/components/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/brand";

export const metadata = { title: "Contact" };

export default function Contact() {
  return (
    <LegalPage title="Contact us">
      <p>We usually reply within 24 hours.</p>
      <p>Email: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
      <p>Registered business address: <i>add your business address here (required for Razorpay activation)</i></p>
    </LegalPage>
  );
}
