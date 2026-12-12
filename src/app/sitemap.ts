import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  return [
    {
      url: `${siteUrl}/`,
      lastModified: "2026-12-12",
      changeFrequency: "monthly",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: "2026-12-12",
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
