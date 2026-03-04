import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/listings"],
      disallow: ["/api/", "/dashboard", "/chat", "/onboarding"],
    },
    sitemap: "https://vitenant.vercel.app/sitemap.xml",
  };
}
