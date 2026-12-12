import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { SignOutButton } from "./AuthButtons";

export default async function SiteHeader() {
  const session = await getServerSession(authOptions);
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <span className="brand-mark">✦</span> {APP_NAME}
      </Link>
      <nav>
        <Link href="/templates">Templates</Link>
        <Link href="/#pricing" className="hide-sm">Pricing</Link>
        {session ? (
          <>
            <Link href="/dashboard">My invites</Link>
            <SignOutButton />
          </>
        ) : (
          <Link href="/signin" className="btn btn-sm">Sign in</Link>
        )}
      </nav>
    </header>
  );
}
