import type { MetadataRoute } from "next";
import { getAllPublishedProjectSlugs } from "@/lib/portfolio-data";
import { getSiteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const projectSlugs = await getAllPublishedProjectSlugs();

  return [
    {
      url: `${siteUrl}/`,
      lastModified: "2026-12-15",
      changeFrequency: "weekly",
      priority: 1.0,
    },
    ...projectSlugs.map((slug) => ({
      url: `${siteUrl}/projects/${slug}`,
      lastModified: "2026-12-15",
      changeFrequency: "monthly" as const,
      priority: 0.85,
    })),
    {
      url: `${siteUrl}/privacy`,
      lastModified: "2026-12-15",
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
