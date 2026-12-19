import type { Metadata } from "next"
import { Landing } from "@/features/landing/Landing"
import { LOCALES } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import { SITE_URL } from "@/lib/site"

/** Visitors reach this page at /km and /en: proxy.ts rewrites those for anyone signed out. */
export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getDictionary()
  const { title, description } = t.landing.meta
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: title },
    description,
    alternates: { canonical: `/${locale}`, languages: { ...Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])), "x-default": "/" } },
    openGraph: {
      type: "website",
      siteName: t.appName,
      url: `/${locale}`,
      title,
      description,
      images: [{ url: "/icons/og", width: 1200, height: 630, alt: t.appName }],
    },
    twitter: { card: "summary_large_image" },
  }
}

export default async function LandingPage() {
  const { locale, t } = await getDictionary()
  return <Landing locale={locale} t={t} />
}
