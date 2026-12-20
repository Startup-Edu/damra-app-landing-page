"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, BookOpen, Swords, Trophy, UserRound, type LucideIcon } from "lucide-react"
import { cx } from "@/ds"
import { Brand } from "@/components/Logo"
import type { Locale } from "@/i18n/config"

export interface NavLabels {
  label: string
  home: string
  learn: string
  compete: string
  leaderboard: string
  me: string
}

/** `also`: pages that belong to a tab without being below it. */
const TABS: Array<{ key: keyof Omit<NavLabels, "label">; path: string; also?: string[]; icon: LucideIcon }> = [
  { key: "home", path: "", also: ["/wallet"], icon: Home },
  { key: "learn", path: "/learn", also: ["/play"], icon: BookOpen },
  { key: "compete", path: "/compete", also: ["/battles", "/exams", "/contests"], icon: Swords },
  { key: "leaderboard", path: "/leaderboard", icon: Trophy },
  { key: "me", path: "/me", icon: UserRound },
]

/** True when `pathname` is the tab's page or below it (home only matches exactly), or belongs to the tab. */
export function isTabActive(pathname: string, locale: Locale, tabPath: string): boolean {
  const within = (path: string) => pathname === `/${locale}${path}` || pathname.startsWith(`/${locale}${path}/`)
  const also = TABS.find((tab) => tab.path === tabPath)?.also ?? []
  return (tabPath === "" ? pathname === `/${locale}` || pathname === `/${locale}/` : within(tabPath)) || also.some(within)
}

/** Presentational tab bar; `pathname` is null while streaming the real nav. */
export function BottomNavView({ locale, labels, pathname }: { locale: Locale; labels: NavLabels; pathname: string | null }) {
  return (
    <nav
      aria-label={labels.label}
      className="fixed inset-x-0 bottom-0 z-[1100] border-t border-line bg-surface-raised pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-56 md:border-t-0 md:border-r md:p-3"
    >
      <Brand className="px-3 py-3 max-md:hidden" />
      <ul className="mx-auto grid max-w-md grid-cols-5 md:flex md:flex-col md:gap-1">
        {TABS.map(({ key, path, icon: Icon }) => {
          const active = pathname !== null && isTabActive(pathname, locale, path)
          return (
            <li key={key}>
              <Link
                href={`/${locale}${path}`}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-colors duration-[120ms] md:min-h-12 md:flex-row md:justify-start md:gap-3 md:rounded-md md:px-3",
                  active ? "text-primary-text md:bg-primary-soft" : "text-ink-muted hover:text-ink md:hover:bg-surface-hover",
                )}
              >
                <Icon size={24} strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                <span className="caption max-w-full truncate font-medium md:text-base">{labels[key]}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** 5 destinations, ≥48px targets: a bar above the home indicator on phones, a side menu from tablets up. */
export function BottomNav({ locale, labels }: { locale: Locale; labels: NavLabels }) {
  const pathname = usePathname()
  return <BottomNavView locale={locale} labels={labels} pathname={pathname} />
}
