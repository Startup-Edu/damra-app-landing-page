"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, BookOpen, Trophy, Wallet, UserRound, type LucideIcon } from "lucide-react"
import { cx } from "@/ds"
import type { Locale } from "@/i18n/config"

export interface NavLabels {
  label: string
  home: string
  learn: string
  leaderboard: string
  wallet: string
  me: string
}

const TABS: Array<{ key: keyof Omit<NavLabels, "label">; path: string; icon: LucideIcon }> = [
  { key: "home", path: "", icon: Home },
  { key: "learn", path: "/learn", icon: BookOpen },
  { key: "leaderboard", path: "/leaderboard", icon: Trophy },
  { key: "wallet", path: "/wallet", icon: Wallet },
  { key: "me", path: "/me", icon: UserRound },
]

/** True when `pathname` is the tab's page or below it (home only matches exactly; a quiz belongs to Learn). */
export function isTabActive(pathname: string, locale: Locale, tabPath: string): boolean {
  const base = `/${locale}${tabPath}`
  if (tabPath === "/learn") {
    return pathname === base || pathname.startsWith(`${base}/`) || pathname === `/${locale}/play` || pathname.startsWith(`/${locale}/play/`)
  }
  return tabPath === "" ? pathname === base || pathname === `${base}/` : pathname === base || pathname.startsWith(`${base}/`)
}

/** Presentational tab bar; `pathname` is null while streaming the real nav. */
export function BottomNavView({ locale, labels, pathname }: { locale: Locale; labels: NavLabels; pathname: string | null }) {
  return (
    <nav
      aria-label={labels.label}
      className="fixed inset-x-0 bottom-0 z-[1100] border-t border-line bg-surface-raised pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.map(({ key, path, icon: Icon }) => {
          const active = pathname !== null && isTabActive(pathname, locale, path)
          return (
            <li key={key}>
              <Link
                href={`/${locale}${path}`}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-colors duration-[120ms]",
                  active ? "text-primary-text" : "text-ink-muted hover:text-ink",
                )}
              >
                <Icon size={24} strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                <span className="caption max-w-full truncate font-medium">{labels[key]}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** Fixed bottom tab bar: 5 destinations, ≥48px targets, above the home indicator. */
export function BottomNav({ locale, labels }: { locale: Locale; labels: NavLabels }) {
  const pathname = usePathname()
  return <BottomNavView locale={locale} labels={labels} pathname={pathname} />
}
