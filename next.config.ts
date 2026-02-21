import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  experimental: {
    // Tree-shake lucide-react so only used icons end up in the bundle
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
