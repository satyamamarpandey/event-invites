export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_NAME: string;
  SUPPORT_EMAIL: string;
  APP_URL: string;
  GOOGLE_SITE_VERIFICATION?: string;
  BING_SITE_VERIFICATION?: string;
  SESSION_SECRET: string;
  TOKEN_ENC_KEY: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  /** Hosted browser used to make PDFs. */
  BROWSER?: Fetcher;
  /** "true" charges for the PDF and video add-on; anything else gives it free. */
  EXPORTS_PAID?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  DEV_BYPASS_PAYMENT?: string;
  /** Comma-separated emails that may manage custom design requests. */
  ADMIN_EMAILS?: string;
  /** Where new-request notices go. Falls back to SUPPORT_EMAIL. */
  TEAM_EMAIL?: string;
  /** Optional mail provider (Resend). Without both, messages wait in the outbox. */
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
};

export const now = () => Date.now();
export const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 20);
