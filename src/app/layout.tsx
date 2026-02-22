import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Navbar } from "@/components/Navbar";
import { GlobalChatPopup } from "@/components/GlobalChatPopup";
import { Footer } from "@/components/Footer";
import { SpeedInsights } from "@vercel/speed-insights/next";
import ClickSpark from "@/components/ClickSpark";
import GradualBlur from "@/components/GradualBlur";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "ViTenant – VIT Roommate Finder",
  description:
    "Find roommates at VIT anonymously and securely. Only for @vitstudent.ac.in students.",
  metadataBase: new URL("https://vitenant.vercel.app"),
  openGraph: {
    title: "ViTenant – VIT Roommate Finder",
    description:
      "Find roommates at VIT anonymously. No real names, no phone numbers — just your campus alias. VIT students only.",
    url: "https://vitenant.vercel.app",
    siteName: "ViTenant",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "ViTenant – VIT Roommate Finder",
    description:
      "Find roommates at VIT anonymously. Only @vitstudent.ac.in emails allowed.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <ClickSpark sparkColor="#3b82f6" sparkSize={12} sparkRadius={22} sparkCount={8} duration={450}>
            <Navbar />
            <main className="min-h-screen">{children}</main>
            <Footer />
            <GlobalChatPopup />
          </ClickSpark>
          {/* Page-level gradual blur overlays */}
          <GradualBlur
            target="page"
            position="top"
            height="5rem"
            strength={1.5}
            divCount={5}
            curve="ease-out"
            opacity={0.8}
            zIndex={40}
          />
          <GradualBlur
            target="page"
            position="bottom"
            height="6rem"
            strength={2}
            divCount={6}
            curve="bezier"
            opacity={0.9}
            zIndex={40}
          />
          <SpeedInsights />
        </Providers>
      </body>
    </html>
  );
}
