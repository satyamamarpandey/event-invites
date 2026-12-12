export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_NAME: string;
  SUPPORT_EMAIL: string;
  APP_URL: string;
  SESSION_SECRET: string;
  TOKEN_ENC_KEY: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  DEV_BYPASS_PAYMENT?: string;
};

export const now = () => Date.now();
export const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 20);
