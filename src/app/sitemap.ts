import type { MetadataRoute } from "next";
import { CALCULATORS, calcPath, calculatorsIn } from "@/calculators/registry";
import { CATEGORIES } from "@/content/categories";
import { SITE } from "@/content/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = CALCULATORS.map((c) => c.updatedAt).sort().at(-1);
  return [
    { url: `${SITE.url}/`, lastModified: latest },
    // 계산기가 있는 카테고리만 (빈 카테고리는 noindex)
    ...CATEGORIES.filter((c) => calculatorsIn(c.slug).length > 0).map((c) => ({
      url: `${SITE.url}/${c.slug}/`,
      lastModified: calculatorsIn(c.slug).map((x) => x.updatedAt).sort().at(-1),
    })),
    ...CALCULATORS.map((c) => ({ url: `${SITE.url}${calcPath(c)}`, lastModified: c.updatedAt })),
    { url: `${SITE.url}/about/` },
    { url: `${SITE.url}/privacy/` },
    { url: `${SITE.url}/contact/` },
  ];
}
