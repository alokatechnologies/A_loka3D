import type { Metadata, Viewport } from "next";
import { NetworkStatus } from "@/components/ui/NetworkStatus";
import { getConfiguredSiteUrl } from "@/lib/siteConfig";
import "./globals.css";

const configuredSiteUrl = getConfiguredSiteUrl();

export const metadata: Metadata = {
  ...(configuredSiteUrl ? { metadataBase: new URL(configuredSiteUrl) } : {}),
  title: "ALOKA AI — Intelligence Beyond Limits",
  description:
    "Meet a new generation of intelligent assistance. One platform. Multiple possibilities. A smarter way to experience AI.",
  keywords: [
    "ALOKA AI",
    "Artificial Intelligence",
    "Autonomous Agents",
    "Voice Intelligence",
    "3D Web",
    "Monochrome AI",
  ],
  authors: [{ name: "ALOKA AI Engineering Team" }],
  creator: "ALOKA AI",
  openGraph: {
    type: "website",
    locale: "en_US",
    ...(configuredSiteUrl ? { url: configuredSiteUrl } : {}),
    title: "ALOKA AI — Intelligence Beyond Limits",
    description:
      "Meet a new generation of intelligent assistance. One platform. Multiple possibilities. A smarter way to experience AI.",
    siteName: "ALOKA AI",
  },
  twitter: {
    card: "summary_large_image",
    title: "ALOKA AI — Intelligence Beyond Limits",
    description:
      "Meet a new generation of intelligent assistance. One platform. Multiple possibilities. A smarter way to experience AI.",
  },
  icons: {
    icon: [
      { url: "/images/aloka-logo.png", type: "image/png" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-white/20 selection:text-white">
        {children}
        <NetworkStatus />
      </body>
    </html>
  );
}
