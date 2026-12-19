import { lang } from "next/root-params"
import { notFound } from "next/navigation"
import { isLocale, type Locale } from "./config"
import type { Dictionary } from "./km"

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  km: () => import("./km").then((m) => m.default),
  en: () => import("./en").then((m) => m.default),
}

/** The current route's locale (root param), 404 for anything else. Server only. */
export async function getLocale(): Promise<Locale> {
  const l = await lang()
  if (!isLocale(l)) notFound()
  return l
}

/** UI strings for the current route's locale. Server only. */
export async function getDictionary(): Promise<{ locale: Locale; t: Dictionary }> {
  const locale = await getLocale()
  return { locale, t: await loaders[locale]() }
}
