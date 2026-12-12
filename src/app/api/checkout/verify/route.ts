import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { markOrderPaid } from "@/lib/payments";

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
  const payment = await prisma.payment.findUnique({ where: { orderId: String(razorpay_order_id) } });
  if (!payment || payment.userId !== userId) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (!verifyPaymentSignature(String(razorpay_order_id), String(razorpay_payment_id), String(razorpay_signature)))
    return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
  await markOrderPaid(payment.orderId, String(razorpay_payment_id));
  return NextResponse.json({ ok: true });
}
