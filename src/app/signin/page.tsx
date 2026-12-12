import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { GoogleButton } from "@/components/AuthButtons";
import { getUserId } from "@/lib/auth";

export const metadata = { title: "Sign in" };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  const safe = callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/dashboard";
  if (await getUserId()) redirect(safe);
  return (
    <>
      <SiteHeader />
      <div className="signin-box">
        <h1 style={{ margin: 0, fontSize: 38 }}>Welcome</h1>
        <p className="muted">Sign in to design, save and share your wedding invitation.</p>
        <GoogleButton callbackUrl={safe} />
        <p className="tiny muted">
          By continuing you agree to our <a href="/legal/terms">Terms</a> and <a href="/legal/privacy">Privacy Policy</a>.
        </p>
      </div>
    </>
  );
}
