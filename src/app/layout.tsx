import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import { ClientShell } from "@/components/ClientShell";
import { SmoothScroll } from "@/components/SmoothScroll";

const inter = Inter({ subsets: ["latin"], display: "swap" });
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "ViTenant – VIT Roommate Finder",
  description:
    "Find roommates at VIT anonymously and securely. Only for @vitstudent.ac.in students.",
  metadataBase: new URL("https://vitenant.vercel.app"),
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "ViTenant – VIT Roommate Finder",
    description:
      "Find roommates at VIT anonymously. No real names, no phone numbers — just your campus alias. VIT students only.",
    url: "https://vitenant.vercel.app",
    siteName: "ViTenant",
    images: [{ url: "/logo.png", width: 512, height: 512 }],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "ViTenant – VIT Roommate Finder",
    description:
      "Find roommates at VIT anonymously. Only @vitstudent.ac.in emails allowed.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Preconnect to Google (OAuth) and Pusher for faster handshakes */}
        <link rel="preconnect" href="https://accounts.google.com" />
        <link rel="dns-prefetch" href="https://accounts.google.com" />
      </head>
      <body className={`${inter.className} ${spaceGrotesk.variable}`}>
        <SmoothScroll />
        <Providers>
          <ClientShell>
            <Navbar />
            <main className="min-h-screen pt-14 pb-24 sm:pt-32 sm:pb-8">{children}</main>
            <Footer />
          </ClientShell>
          <SpeedInsights />
          <Analytics />
        </Providers>
      </body>
    </html>
  );
}
