import LegalPage from "@/components/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/brand";

export const metadata = { title: "Refund & Cancellation Policy" };

export default function Refunds() {
  return (
    <LegalPage title="Refund & Cancellation Policy">
      <p>Not happy? Email {SUPPORT_EMAIL} from your account email within <b>7 days</b> of payment and we will refund you in full. No questions asked.</p>
      <ul>
        <li>Refunds go back to the original payment method via Razorpay, usually within 5–7 business days.</li>
        <li>A refunded invitation is unpublished. Export your RSVPs first if you need them.</li>
        <li>As this is a digital service delivered instantly, there is nothing to ship or return.</li>
      </ul>
    </LegalPage>
  );
}
