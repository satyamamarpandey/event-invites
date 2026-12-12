import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { markOrderPaid } from "@/lib/payments";

// Backup path: if the guest closes the tab before the checkout callback runs,
// Razorpay still tells us the order was paid. Subscribe to payment.captured,
// order.paid and payment.failed in the Razorpay dashboard.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") || ""))
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  const evt = JSON.parse(raw);
  const pay = evt?.payload?.payment?.entity;
  const orderId: string | undefined = pay?.order_id || evt?.payload?.order?.entity?.id;
  if (!orderId) return NextResponse.json({ ok: true });
  if (evt.event === "payment.captured" || evt.event === "order.paid") await markOrderPaid(orderId, pay?.id ?? null);
  else if (evt.event === "payment.failed") await prisma.payment.updateMany({ where: { orderId, status: "created" }, data: { status: "failed" } });
  return NextResponse.json({ ok: true });
}
