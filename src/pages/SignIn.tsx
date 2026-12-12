import { Navigate, useSearchParams } from "react-router-dom";
import Layout, { GoogleButton } from "@/components/Layout";
import { useMe } from "@/lib/api";

export default function SignIn() {
  const [sp] = useSearchParams();
  const next = sp.get("next") || "/dashboard";
  const { me } = useMe();
  if (me?.user) return <Navigate to={next} replace />;
  return (
    <Layout>
      <div className="signin-box">
        <h1>Welcome</h1>
        <p className="muted">Sign in to design, save and share your invitation.</p>
        <GoogleButton next={next} />
        <p className="tiny muted">By continuing you agree to our <a href="/legal/terms">Terms</a> and <a href="/legal/privacy">Privacy Policy</a>.</p>
      </div>
    </Layout>
  );
}
