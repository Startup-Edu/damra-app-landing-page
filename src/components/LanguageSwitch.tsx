"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { LOCALES, type Locale } from "@/i18n/config"
import { cx } from "@/ds"

const LABEL: Record<Locale, string> = { km: "ខ្មែរ", en: "English" }

/** Swaps the locale segment of the current URL (keeps the page and its query). */
export function swapLocale(pathname: string, to: Locale): string {
  const parts = pathname.split("/")
  if (LOCALES.includes(parts[1] as Locale)) parts[1] = to
  else parts.splice(1, 0, to)
  return parts.join("/") || `/${to}`
}

export function LanguageSwitch({ current, className }: { current: Locale; className?: string }) {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  return (
    <nav aria-label="Language" className={cx("flex gap-1", className)}>
      {LOCALES.map((l) =>
        l === current ? (
          <span key={l} aria-current="true" className="label rounded-md px-3 py-1.5 bg-primary-soft text-primary-text" lang={l}>
            {LABEL[l]}
          </span>
        ) : (
          <Link
            key={l}
            href={`${swapLocale(pathname, l)}${search ? `?${search}` : ""}`}
            lang={l}
            hrefLang={l}
            className="label rounded-md px-3 py-1.5 text-ink-muted hover:bg-surface-hover"
            prefetch={false}
          >
            {LABEL[l]}
          </Link>
        ),
      )}
    </nav>
  )
}
