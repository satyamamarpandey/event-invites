import { CLERK_KEY } from "@/lib/api";
import type { ReactNode } from "react";
import Layout from "@/components/Layout";
import { useMe } from "@/lib/api";

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Layout>
      <div className="page page-narrow prose">
        <h1>{title}</h1>
        <p className="tiny muted">Last updated: December 2026. Template text: have it reviewed for your business before launch.</p>
        {children}
      </div>
    </Layout>
  );
}
const useEmail = () => useMe().me?.supportEmail || "contact@brandsap.com";

export function Terms() {
  const email = useEmail();
  return (
    <LegalPage title="Terms of Service">
      <p>Event Invites lets you design and publish an interactive invitation website (&ldquo;Invitation&rdquo;) and share it by link.</p>
      <h2>Accounts</h2><p>{CLERK_KEY ? "You sign in through Clerk, with email or Google." : "You sign in with Google."} You are responsible for the content you publish, including names, photos and music, and confirm you have the right to use it.</p>
      <h2>Payment</h2><p>Designing and previewing is free. Publishing an Invitation is a one-time payment (₹199 in India or US$3 internationally), processed by Razorpay. There is no subscription.</p>
      <h2>Your photos</h2><p>Photos and music are stored in your own Google Drive, in a folder the app creates. You can view, download, edit or delete them in Drive at any time. If you delete a file in Drive, it disappears from your Invitation.</p>
      <h2>Service</h2><p>Published Invitations stay online for at least 12 months after the event date. You can edit your Invitation at any time. We may remove content that is unlawful or abusive.</p>
      <h2>Liability</h2><p>The service is provided as is. Our total liability is limited to the amount you paid for the Invitation concerned.</p>
      <h2>Contact</h2><p>{email}</p>
    </LegalPage>
  );
}
export function Privacy() {
  const email = useEmail();
  return (
    <LegalPage title="Privacy Policy">
      <p>Written to meet India&apos;s DPDP Act 2023, the UK and EU GDPR, and US state privacy laws such as the CCPA.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Hosts: name, email and profile photo from {CLERK_KEY ? "sign-in (handled by Clerk)" : "Google sign-in"}; invitation text; payment records (card and UPI details are handled by Razorpay and never reach us).</li>
        <li>Google Drive: if you connect Drive, we request the <code>drive.file</code> permission, which only lets us see files this app creates. We cannot read anything else in your Drive. We store an encrypted token so guests can add photos to your album.</li>
        <li>Guests: only what they submit (RSVP name, contact, dietary needs, wishes, photos). Guest photos go straight into the host&apos;s Google Drive.</li>
        <li>Guest names on shared links: when a guest enters their name and accepts an invitation, we record that name with the time they first and last opened it, and their reply if they send one. Only that invitation&apos;s host can see this. Their browser keeps a random id so a repeat visit is not counted as a new guest; we store only a one-way hash of it, and no device fingerprint. Opening an invitation never confirms attendance. Hosts can remove a guest&apos;s record, and deleting an invitation deletes all of its guest records.</li>
      </ul>
      <h2>How we use it</h2><p>Only to run the service. We do not sell personal data or use it for advertising.</p>
      <h2>Processors</h2><p>Cloudflare (hosting, database), Google (sign-in, Drive), Razorpay (payments).</p>
      <h2>Your rights</h2><p>Delete an invitation at any time. Disconnect Drive from your dashboard or at myaccount.google.com/permissions. For access or deletion requests, email {email}.</p>
    </LegalPage>
  );
}
export function Refunds() {
  const email = useEmail();
  return (
    <LegalPage title="Refund & Cancellation Policy">
      <p>Not happy? Email {email} from your account email within <b>7 days</b> of payment and we&apos;ll refund you in full.</p>
      <ul>
        <li>Refunds go back to the original payment method via Razorpay, usually within 5–7 business days.</li>
        <li>A refunded invitation is unpublished. Your photos stay in your Google Drive.</li>
        <li>This is a digital service delivered instantly; there is nothing to ship or return.</li>
      </ul>
    </LegalPage>
  );
}
export function Contact() {
  const email = useEmail();
  return (
    <LegalPage title="Contact us">
      <p>We usually reply within 24 hours.</p>
      <p>Email: <a href={`mailto:${email}`}>{email}</a></p>
      <p>Registered business address: <i>add your business address here (required for Razorpay activation)</i></p>
    </LegalPage>
  );
}
