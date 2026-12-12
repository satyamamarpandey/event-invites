import type { Metadata, Viewport } from "next";
import Providers from "@/components/Providers";
import { APP_NAME, APP_URL } from "@/lib/brand";
import "./globals.css";
import "./invite.css";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: `${APP_NAME} · Interactive wedding invitations`, template: `%s · ${APP_NAME}` },
  description: "Beautiful interactive wedding invitation websites. Pick a template, make it yours and share one link on WhatsApp, iMessage or email. RSVPs, wishes, photo album and maps built in.",
  openGraph: { siteName: APP_NAME, type: "website" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#faf6ee" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Jost:wght@300;400;500;600&display=swap"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
