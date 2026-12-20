import type { Locale } from "@/i18n/config"
import type { AnswerItem } from "@/features/play/types"

// Pages are drawn on a server that may run in another country: always Cambodian time.
const date = (locale: string, time?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Phnom_Penh", ...time })
const TIME = { hour: "numeric", minute: "2-digit" } as const
const EN_DATE = date("en-US")
const EN_DATE_TIME = date("en-US", TIME)
const KM_DATE = date("km-KH")
const KM_DATE_TIME = date("km-KH", TIME)

/**
 * Formats API dates. Mobile endpoints send calendar dates as `DD-MM-YYYY`
 * (home's featured contest end date; seeded data) while sessions send ISO
 * strings. Read as a day in Cambodia so the calendar day never shifts.
 */
export function formatApiDate(value: string | null | undefined, locale: Locale, withTime = false): string {
  if (!value) return "—"
  const calendar = /^(\d{2})-(\d{2})-(\d{4})(?:[ T].*)?$/.exec(value)
  let date: Date
  if (calendar) {
    date = new Date(`${calendar[3]}-${calendar[2]}-${calendar[1]}T00:00:00+07:00`)
  } else {
    const ms = Date.parse(value)
    if (!Number.isFinite(ms)) return value
    date = new Date(ms)
  }
  if (Number.isNaN(date.getTime())) return value
  return (locale === "km" ? (withTime ? KM_DATE_TIME : KM_DATE) : withTime ? EN_DATE_TIME : EN_DATE).format(date)
}

/** Thousands-separated number in the player's locale (Khmer uses Khmer digits). */
export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "km" ? "km-KH" : "en-US").format(value)
}

/** Bilingual display text: the locale's language, falling back to the other. */
export function localizedText(locale: Locale, en: string | null | undefined, kh: string | null | undefined): string {
  const first = locale === "km" ? kh : en
  const second = locale === "km" ? en : kh
  return first || second || ""
}

/** Option/item text from seed content (`text`) or bilingual API content (`textEn`/`textKh`). */
export function itemText(item: AnswerItem, locale: Locale): string {
  return localizedText(locale, item.textEn ?? item.text, item.textKh)
}
