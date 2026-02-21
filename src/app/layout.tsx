import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Navbar } from "@/components/Navbar";
import { GlobalChatPopup } from "@/components/GlobalChatPopup";
import { Footer } from "@/components/Footer";
import { SpeedInsights } from "@vercel/speed-insights/next";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "ViTenant – VIT Roommate Finder",
  description:
    "Find roommates at VIT anonymously and securely. Only for @vitstudent.ac.in students.",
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
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <GlobalChatPopup />
          <SpeedInsights />
        </Providers>
      </body>
    </html>
  );
}
