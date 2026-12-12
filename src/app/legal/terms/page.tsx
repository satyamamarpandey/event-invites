import LegalPage from "@/components/LegalPage";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/brand";

export const metadata = { title: "Terms of Service" };

export default function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <p>{APP_NAME} lets you design and publish an interactive wedding invitation website (&ldquo;Invitation&rdquo;) and share it by link.</p>
      <h2>Accounts</h2>
      <p>You sign in with Google. You are responsible for the content you publish, including names, photos and music, and confirm you have the right to use it.</p>
      <h2>Payment</h2>
      <p>Designing and previewing is free. Publishing an Invitation is a one-time payment (₹499 in India or US$6 internationally, inclusive of applicable taxes unless stated otherwise), processed by Razorpay. There is no subscription.</p>
      <h2>Service</h2>
      <p>Published Invitations stay online for at least 12 months after the wedding date. You can edit your Invitation at any time. We may remove content that is unlawful or abusive.</p>
      <h2>Guest content</h2>
      <p>Guests can post wishes, RSVPs and photos to your Invitation. You can hide or delete them from your dashboard.</p>
      <h2>Liability</h2>
      <p>The service is provided as is. Our total liability is limited to the amount you paid for the Invitation concerned.</p>
      <h2>Contact</h2>
      <p>{SUPPORT_EMAIL}</p>
    </LegalPage>
  );
}
