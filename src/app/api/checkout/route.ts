import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { getOwnedInvite } from "@/lib/invites-server";
import { isCurrency, PRICES } from "@/lib/pricing";
import { createOrder, razorpayConfigured } from "@/lib/razorpay";

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { inviteId, currency } = await req.json();
  const invite = await getOwnedInvite(String(inviteId), userId);
  if (!invite) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (invite.paid) return NextResponse.json({ alreadyPaid: true });

  if (process.env.DEV_BYPASS_PAYMENT === "true" && process.env.NODE_ENV !== "production") {
    await prisma.invite.update({ where: { id: invite.id }, data: { paid: true, paidAt: new Date() } });
    return NextResponse.json({ alreadyPaid: true, bypass: true });
  }
  if (!razorpayConfigured()) return NextResponse.json({ error: "Payments are not configured yet" }, { status: 503 });

  const cur = isCurrency(currency) ? currency : "USD";
  const price = PRICES[cur];
  const order = await createOrder({
    amount: price.amount,
    currency: cur,
    receipt: `inv_${invite.id}`.slice(0, 40),
    notes: { inviteId: invite.id, userId },
  });
  await prisma.payment.create({
    data: { inviteId: invite.id, userId, orderId: order.id, amount: price.amount, currency: cur },
  });
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return NextResponse.json({
    keyId: process.env.RAZORPAY_KEY_ID,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    prefill: { name: user?.name || "", email: user?.email || "" },
  });
}
