import type { MetadataRoute } from "next"
import { LOCALES } from "@/i18n/config"
import { SITE_URL } from "@/lib/site"

/** Only the landing page is worth indexing; every other page needs an account. */
export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}/${l}`]))
  return LOCALES.map((l) => ({ url: `${SITE_URL}/${l}`, alternates: { languages } }))
}
