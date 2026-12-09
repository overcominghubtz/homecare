import { APP_NAME } from "@/lib/brand";
import type { Metadata, Viewport } from "next";
import { Nunito_Sans, Montserrat, Geist_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Nunito_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const sora = Montserrat({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Home care management system",
  applicationName: APP_NAME,
  // Installed to the home screen, iOS needs these for a full-screen app
  // and for web push notifications (iOS 16.4+).
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

// Explicitly declares this app as light-only. Without this, some mobile
// browsers (notably Chrome on Android with "Force dark" enabled) heuristically
// re-theme pages that don't declare a color-scheme, which can invert form
// input backgrounds/text independently of our own CSS and make typed text
// invisible.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
  themeColor: "#0b5fd0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${sora.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
