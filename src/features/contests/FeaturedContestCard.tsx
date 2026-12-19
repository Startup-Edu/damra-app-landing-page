import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Badge, Card, buttonClass } from "@/ds"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { formatApiDate, formatNumber } from "@/lib/display"
import type { FeaturedBattle } from "./types"
import { contestAction, contestBadge, contestActionHref, contestActionLabel } from "./labels"

interface FeaturedContestCardProps {
  contest: FeaturedBattle
  locale: Locale
  t: Dictionary
}

/**
 * Home's contest entry point. The badge and CTA are derived from the API's
 * lifecycle fields, so a LIVE contest can never be shown as "Coming soon".
 */
export function FeaturedContestCard({ contest, locale, t }: FeaturedContestCardProps) {
  const action = contestAction(contest)
  const badge = contestBadge(contest, t, locale)

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <p className="body-sm font-medium text-ink">{t.home.featured}</p>
        <Badge tone={badge.tone}>{badge.text}</Badge>
      </div>

      <Link href={`/${locale}/contests/${contest.contestId}`} className="mt-2 block">
        <p className="h4 text-ink">{contest.title}</p>
      </Link>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-md bg-surface-sunken p-2">
          <p className="caption text-ink-muted">{t.contests.entryFee}</p>
          <p className="body-sm font-medium text-ink">{formatNumber(contest.entryFeeCoins, locale)}</p>
        </div>
        <div className="rounded-md bg-surface-sunken p-2">
          <p className="caption text-ink-muted">{t.contests.prizePool}</p>
          <p className="body-sm font-medium text-ink">{formatNumber(contest.prizePoolCoins, locale)}</p>
        </div>
        <div className="rounded-md bg-surface-sunken p-2">
          <p className="caption text-ink-muted">{t.contests.participants}</p>
          <p className="body-sm font-medium text-ink">{formatNumber(contest.participantCount, locale)}</p>
        </div>
      </div>

      <p className="caption mt-2 text-ink-subtle">
        {format(t.contests.ends, { date: formatApiDate(contest.endAt, locale, true) })}
      </p>

      <Link
        href={contestActionHref(locale, contest, action)}
        className={buttonClass({ variant: "primary", size: "lg", fullWidth: true }) + " mt-3"}
      >
        {contestActionLabel(action, contest, t, locale)}
        <ArrowRight size={16} aria-hidden />
      </Link>

      <Link href={`/${locale}/contests`} className="caption mt-1 flex min-h-11 items-center justify-center gap-1 text-link">
        {t.contests.seeAll}
        <ArrowRight size={14} aria-hidden />
      </Link>
    </Card>
  )
}
