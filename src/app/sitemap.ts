import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { PRESIDENT_OFFICE_PATH } from "@/lib/constants/site";
import { absoluteUrl } from "@/lib/seo";
import { getSitemapRecords } from "@/server/services/sitemap.service";

// Pages that always exist. The status lookup and the donation return page are left out: they have
// nothing for a search to find.
const STATIC_PATHS = [
  "/",
  "/about",
  "/team",
  "/governance",
  "/departments",
  PRESIDENT_OFFICE_PATH,
  "/programs",
  "/institutions",
  "/apply",
  "/careers",
  "/research",
  "/news",
  "/faqs",
  "/donate",
  "/contact",
  "/privacy-policy",
  "/terms",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // The sitemap reads the database, so it is built on request and never during `npm run build`.
  await connection();
  const records = await getSitemapRecords();
  const detailPages = [
    ["/departments", records.departments],
    ["/programs", records.programs],
    ["/institutions", records.institutions],
    ["/careers", records.vacancies],
    ["/research", records.publications],
    ["/news", records.news],
  ] as const;

  return [
    ...STATIC_PATHS.map((path) => ({ url: absoluteUrl(path) })),
    ...detailPages.flatMap(([base, items]) =>
      items.map((item) => ({
        url: absoluteUrl(`${base}/${item.slug}`),
        lastModified: item.updatedAt,
      })),
    ),
  ];
}
