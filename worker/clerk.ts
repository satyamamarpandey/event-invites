import { createClerkClient, verifyToken } from "@clerk/backend";
import type { Env } from "./env";

export type ClerkIdentity = { email: string; name: string | null; image: string | null };

/** Sites allowed to have issued the token; the Vite dev server only counts when the app itself is local. */
function allowedOrigins(env: Env): string[] {
  const origin = new URL(env.APP_URL).origin;
  return /localhost|127\.0\.0\.1/.test(origin) ? [origin, "http://localhost:5173"] : [origin];
}

/** Who a Clerk session token belongs to, or null if the token is bad or the email is not verified. */
export async function clerkIdentity(env: Env, token: string): Promise<ClerkIdentity | null> {
  const secretKey = env.CLERK_SECRET_KEY!;
  try {
    const { sub } = await verifyToken(token, { secretKey, authorizedParties: allowedOrigins(env) });
    const user = await createClerkClient({ secretKey }).users.getUser(sub);
    const primary = user.primaryEmailAddress;
    if (!primary || primary.verification?.status !== "verified") return null;
    return { email: primary.emailAddress.toLowerCase(), name: user.fullName, image: user.imageUrl || null };
  } catch (error) {
    console.error("Clerk sign-in failed", error instanceof Error ? error.message : error);
    return null;
  }
}
