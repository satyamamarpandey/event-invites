import type { Env } from "./env";
import { hmacHex, safeEqual } from "./crypto";

export const razorpayReady = (env: Env) => !!(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

export async function createOrder(env: Env, input: { amount: number; currency: string; receipt: string; notes: Record<string, string> }) {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`, "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const j = (await res.json()) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
  if (!res.ok || !j.id) throw new Error(j.error?.description || "Could not create Razorpay order");
  return j as { id: string; amount: number; currency: string };
}

export async function verifyPayment(env: Env, orderId: string, paymentId: string, signature: string) {
  return safeEqual(await hmacHex(env.RAZORPAY_KEY_SECRET || "", `${orderId}|${paymentId}`), signature || "");
}

export async function verifyWebhook(env: Env, raw: string, signature: string) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) return false;
  return safeEqual(await hmacHex(env.RAZORPAY_WEBHOOK_SECRET, raw), signature || "");
}
