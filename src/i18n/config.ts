/** Locales live in the URL (/km/…, /en/…) so each language's shell is prerendered. */
export const LOCALES = ["km", "en"] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = "km"
export const LOCALE_COOKIE = "dp_locale"

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v)

/** `<html lang>` value. */
export const htmlLang = (l: Locale) => (l === "km" ? "km" : "en")

/** Fills `{name}` placeholders. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m))
}

/** Picks the right language from bilingual API content (`*Kh` / `*En`, or `_kh` / `_en`), with fallback. */
export function pick(record: Record<string, unknown> | null | undefined, base: string, locale: Locale): string {
  if (!record) return ""
  const kh = record[`${base}Kh`] ?? record[`${base}_kh`] ?? record[`${base}KH`]
  const en = record[`${base}En`] ?? record[`${base}_en`] ?? record[base]
  const first = locale === "km" ? kh : en
  const second = locale === "km" ? en : kh
  return String(first || second || "")
}

/** Locale to use when the URL has none: cookie, then Accept-Language, then Khmer. */
export function negotiateLocale(cookieValue: string | undefined, acceptLanguage: string | null): Locale {
  if (isLocale(cookieValue)) return cookieValue
  const tags = (acceptLanguage ?? "")
    .split(",")
    .map((p) => p.split(";")[0].trim().toLowerCase())
    .filter(Boolean)
  for (const t of tags) {
    if (t.startsWith("km")) return "km"
    if (t.startsWith("en")) return "en"
  }
  return DEFAULT_LOCALE
}
