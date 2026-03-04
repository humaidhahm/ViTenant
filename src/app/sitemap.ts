import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://vitenant.vercel.app", changeFrequency: "weekly", priority: 1 },
    { url: "https://vitenant.vercel.app/listings", changeFrequency: "daily", priority: 0.9 },
    { url: "https://vitenant.vercel.app/login", changeFrequency: "yearly", priority: 0.5 },
    { url: "https://vitenant.vercel.app/counselling-info", changeFrequency: "monthly", priority: 0.5 },
    { url: "https://vitenant.vercel.app/terms", changeFrequency: "yearly", priority: 0.3 },
    { url: "https://vitenant.vercel.app/feedback", changeFrequency: "yearly", priority: 0.3 },
  ];
}
