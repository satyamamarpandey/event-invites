import { prisma } from "./db";
import { clientIp, rateLimit } from "./ratelimit";

/** Guest endpoints only work on published (paid) invites. */
export async function guestGuard(req: Request, slug: string, bucket: string, limit = 10) {
  if (!rateLimit(`${bucket}:${clientIp(req.headers)}`, limit, 10 * 60_000)) return { error: "Too many requests, try again in a few minutes", status: 429 } as const;
  const invite = await prisma.invite.findUnique({ where: { slug } });
  if (!invite || !invite.paid) return { error: "This invitation is not live", status: 404 } as const;
  return { invite } as const;
}
