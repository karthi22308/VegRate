import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/src/config/site";
import { getPriceDataset } from "@/src/lib/prices";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/$/, "");
  const dataset = getPriceDataset();
  const lastModified =
    dataset.status === "ready" && dataset.data.lastUpdated
      ? new Date(dataset.data.lastUpdated)
      : new Date();

  return [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];
}
