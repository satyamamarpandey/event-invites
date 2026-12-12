import { prisma } from "./db";

/** Idempotent: safe to call from both the checkout callback and the webhook. */
export async function markOrderPaid(orderId: string, paymentId: string | null) {
  const payment = await prisma.payment.findUnique({ where: { orderId } });
  if (!payment) return null;
  if (payment.status !== "paid") {
    await prisma.$transaction([
      prisma.payment.update({ where: { orderId }, data: { status: "paid", paymentId: paymentId ?? payment.paymentId } }),
      prisma.invite.update({ where: { id: payment.inviteId }, data: { paid: true, paidAt: new Date() } }),
    ]);
  }
  return payment;
}
