import Link from "next/link"
import { ArrowRight, Coins, Trophy } from "lucide-react"
import { Badge, Card, buttonClass } from "@/ds"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { formatApiDate, formatNumber } from "@/lib/display"
import type { ContestSummary } from "./types"
import { contestAction, contestActionHref, contestActionLabel, contestBadge } from "./labels"

interface ContestListCardProps {
  contest: ContestSummary
  locale: Locale
  t: Dictionary
}

/** A contest in a list: lifecycle badge, dates, fee/prize and one primary action. */
export function ContestListCard({ contest, locale, t }: ContestListCardProps) {
  const action = contestAction(contest)
  const badge = contestBadge(contest, t, locale)
  const dateLine =
    contest.status === "LIVE" || contest.status === "ENDED" || contest.status === "SETTLED"
      ? format(t.contests.ends, { date: formatApiDate(contest.endAt, locale, true) })
      : format(t.contests.starts, { date: formatApiDate(contest.startAt, locale, true) })

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/${locale}/contests/${contest.contestId}`} className="body font-medium text-ink">
            {contest.title}
          </Link>
          <p className="caption mt-1 text-ink-muted">{dateLine}</p>
        </div>
        <Badge tone={badge.tone}>{badge.text}</Badge>
      </div>

      <div className="mt-3 flex flex-wrap gap-3">
        <span className="caption flex items-center gap-1 text-ink-muted">
          <Coins size={14} aria-hidden />
          {formatNumber(contest.entryFeeCoins, locale)} {t.contests.entry}
        </span>
        <span className="caption flex items-center gap-1 text-ink-muted">
          <Trophy size={14} aria-hidden />
          {formatNumber(contest.totalPrizeCoins, locale)} {t.contests.prize}
        </span>
        <span className="caption text-ink-muted">
          {format(t.contests.minutes, { count: contest.timeLimitMinutes })} · {contest.questionsCount} {t.contests.questions}
        </span>
      </div>

      <Link
        href={contestActionHref(locale, contest, action)}
        className={buttonClass({ variant: action === "join" || action === "continue" || action === "start" ? "primary" : "secondary", size: "lg", fullWidth: true }) + " mt-3"}
      >
        {contestActionLabel(action, contest, t, locale)}
        <ArrowRight size={16} aria-hidden />
      </Link>
    </Card>
  )
}
