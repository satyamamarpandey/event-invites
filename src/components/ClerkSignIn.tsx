import { ClerkProvider, SignIn, useAuth, useClerk } from "@clerk/react";
import { useEffect, useState } from "react";
import { api, refreshMe } from "@/lib/api";

type Props = { publishableKey: string; next: string; signingOut: boolean };

/** Clerk proves who the visitor is; the Worker then starts this app's own session. */
export default function ClerkSignIn({ publishableKey, next, signingOut }: Props) {
  return (
    <ClerkProvider publishableKey={publishableKey}>
      <Exchange next={next} signingOut={signingOut} />
    </ClerkProvider>
  );
}

function Exchange({ next, signingOut }: { next: string; signingOut: boolean }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const clerk = useClerk();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoaded) return;
    if (signingOut) {
      clerk.signOut().then(() => location.replace("/"));
      return;
    }
    if (!isSignedIn) return;
    getToken()
      .then((token) => api("/api/auth/clerk", { method: "POST", headers: { Authorization: `Bearer ${token}` } }))
      .then(refreshMe)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not sign you in"));
  }, [isLoaded, isSignedIn, signingOut]);

  if (error) {
    return (
      <>
        <p role="alert">{error}</p>
        <button className="btn" onClick={() => clerk.signOut().then(() => setError(""))}>Try another account</button>
      </>
    );
  }
  if (!isLoaded || isSignedIn || signingOut) return <p className="muted">One moment…</p>;
  const back = `/signin?next=${encodeURIComponent(next)}`;
  return <SignIn routing="hash" forceRedirectUrl={back} signUpForceRedirectUrl={back} />;
}
