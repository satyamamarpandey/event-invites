import { lazy, Suspense } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import Layout, { GoogleButton } from "@/components/Layout";
import Effects from "@/invite/Effects";
import { CLERK_KEY, useMe } from "@/lib/api";
import Icon, { BrandMark } from "@/components/site/icons";
import type { Palette } from "@shared/model";

const ClerkSignIn = lazy(() => import("@/components/ClerkSignIn"));

const PALETTE: Palette = { primary: "#6e1a26", accent: "#b48a3c", background: "#faf6ee", surface: "#fffdf8", text: "#2a2420", petal: "#e59aa6" };

export default function SignIn() {
  const [sp] = useSearchParams();
  const raw = sp.get("next") || "/dashboard";
  // only paths on this site
  const next = /^\/(?![\/\\])/.test(raw) ? raw : "/dashboard";
  const { me } = useMe();
  if (me?.user) return <Navigate to={next} replace />;
  return (
    <Layout>
      <div className="signin-wrap">
        <div className="site-fx" aria-hidden><Effects kind="petals" palette={PALETTE} burstKey={1} ambient intensity={0.3} /></div>
        <div className="signin-box">
          <span className="signin-mark"><BrandMark size={34} /></span>
          <p className="kicker">Welcome</p>
          <h1>Let&apos;s make something <em>beautiful</em></h1>
          <p className="muted">Sign in to design, save and share your invitation. Designing is free.</p>
          {CLERK_KEY ? (
            <Suspense fallback={<p className="muted">One moment…</p>}>
              <ClerkSignIn publishableKey={CLERK_KEY} next={next} signingOut={sp.has("signout")} />
            </Suspense>
          ) : (
            <GoogleButton next={next} />
          )}
          <ul className="signin-points">
            <li><Icon name="check" size={15} /> Your drafts are saved automatically</li>
            <li><Icon name="check" size={15} /> Photos stay in your own Google Drive</li>
            <li><Icon name="check" size={15} /> Pay only when you publish</li>
          </ul>
          <p className="tiny muted">By continuing you agree to our <a href="/legal/terms">Terms</a> and <a href="/legal/privacy">Privacy Policy</a>.</p>
        </div>
      </div>
    </Layout>
  );
}
