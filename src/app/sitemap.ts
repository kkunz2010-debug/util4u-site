import type { MetadataRoute } from "next";
import { ACTIVE_CATEGORIES, CALCULATORS, calcPath, calculatorsIn, isThinCategory } from "@/calculators/registry";
import { GUIDES, guidePath } from "@/guides/registry";
import { SITE } from "@/content/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = CALCULATORS.map((c) => c.updatedAt).sort().at(-1);
  return [
    { url: `${SITE.url}/`, lastModified: latest },
    ...ACTIVE_CATEGORIES.filter((c) => !isThinCategory(c.slug)).map((c) => ({
      url: `${SITE.url}/${c.slug}/`,
      lastModified: calculatorsIn(c.slug).map((x) => x.updatedAt).sort().at(-1),
    })),
    ...CALCULATORS.map((c) => ({ url: `${SITE.url}${calcPath(c)}`, lastModified: c.updatedAt })),
    { url: `${SITE.url}/guide/`, lastModified: GUIDES.map((g) => g.updatedAt).sort().at(-1) },
    ...GUIDES.map((g) => ({ url: `${SITE.url}${guidePath(g)}`, lastModified: g.updatedAt })),
    { url: `${SITE.url}/about/` },
    { url: `${SITE.url}/privacy/` },
    { url: `${SITE.url}/contact/` },
  ];
}
