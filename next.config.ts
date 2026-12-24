import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  experimental: {
    // Tree-shake these packages so only used exports end up in the bundle
    optimizePackageImports: [
      "lucide-react",
      "motion/react",
      "gsap",
      "three",
      "zod",
    ],
  },
  // Long-lived cache headers for static assets (fonts, JS chunks, images)
  headers: async () => [
    {
      source: "/:all*(svg|jpg|png|webp|avif|woff2|woff|ttf)",
      headers: [
        { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
      ],
    },
    {
      source: "/_next/static/:path*",
      headers: [
        { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
      ],
    },
  ],
  redirects: async () => [
    { source: "/signup", destination: "/login", permanent: true },
    { source: "/hostel-info", destination: "/archive-2026", permanent: true },
    { source: "/counselling-info", destination: "/archive-2026", permanent: true },
  ],
};

export default nextConfig;
