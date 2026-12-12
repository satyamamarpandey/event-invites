import LegalPage from "@/components/LegalPage";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/brand";

export const metadata = { title: "Privacy Policy" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>This policy explains what {APP_NAME} collects and why. It is written to meet India&apos;s DPDP Act 2023, the UK GDPR and EU GDPR, and US state privacy laws such as the CCPA.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Couples: name, email and profile photo from Google sign-in; invitation content and photos you upload; payment records (card and UPI details are handled by Razorpay and never reach us).</li>
        <li>Guests: what they choose to submit (RSVP name, contact, dietary needs, wishes, photos), plus standard server logs.</li>
      </ul>
      <h2>How we use it</h2>
      <p>Only to run the service: show your invitation, deliver responses to you, process payment and provide support. We do not sell personal data or use it for advertising.</p>
      <h2>Sharing</h2>
      <p>With processors that run the service: hosting, database, file storage, Google (sign-in) and Razorpay (payments).</p>
      <h2>Retention and your rights</h2>
      <p>You can delete an invitation at any time, which deletes its RSVPs, wishes and photos. To access, correct or delete your account data, email {SUPPORT_EMAIL}.</p>
    </LegalPage>
  );
}
