// Prices are decided on the server: the client only picks a currency from this list.
// To add a currency (GBP, EUR, AED...), add it here and enable it in Razorpay's
// international payments settings.
export const PRICES = {
  INR: { amount: 49900, display: "₹499", label: "India (UPI, cards, netbanking, wallets)" },
  USD: { amount: 600, display: "$6", label: "International cards (US, UK, EU and more)" },
} as const;

export type Currency = keyof typeof PRICES;

export function isCurrency(c: unknown): c is Currency {
  return typeof c === "string" && c in PRICES;
}

/** Pick a currency from the visitor's country (set by Vercel / Cloudflare at the edge). */
export function currencyForCountry(country: string | null | undefined): Currency {
  return (country || "").toUpperCase() === "IN" ? "INR" : "USD";
}

export function countryFromHeaders(h: Headers): string | null {
  return h.get("x-vercel-ip-country") || h.get("cf-ipcountry") || h.get("x-country") || null;
}
