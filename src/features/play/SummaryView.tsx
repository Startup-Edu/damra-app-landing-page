import Link from "next/link"
import { Badge, Card, buttonClass } from "@/ds"
import { format } from "@/i18n/config"
import { formatNumber } from "@/lib/display"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import type { PlaySummary } from "./types"
import { ReviewList } from "./ReviewList"

interface SummaryViewProps {
  summary: PlaySummary
  locale: Locale
  labels: Dictionary["play"]
  learnHref: string
  homeHref: string
}

/** Post-game score + full answer review (only revealed after completion). */
export function SummaryView({ summary, locale, labels, learnHref, homeHref }: SummaryViewProps) {
  return (
    <div className="flex flex-col gap-4 pb-6">
      <Card className="text-center">
        <Badge tone="success">{labels.correct}</Badge>
        <h2 className="h2 mt-3 text-ink">{labels.completedTitle}</h2>
        <p className="body mt-1 text-ink-muted">{format(labels.completedDesc, { score: formatNumber(summary.score, locale) })}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-md bg-surface-sunken p-3">
            <p className="caption text-ink-muted">{labels.correct}</p>
            <p className="h4 text-ink">{format(labels.correctCount, { correct: summary.correctCount, total: summary.totalQuestions })}</p>
          </div>
          <div className="rounded-md bg-surface-sunken p-3">
            <p className="caption text-ink-muted">XP</p>
            <p className="h4 text-ink">{format(labels.xpEarned, { xp: formatNumber(summary.bankedXp, locale) })}</p>
          </div>
        </div>
      </Card>

      <ReviewList review={summary.review} locale={locale} labels={labels} />

      <div className="grid gap-2">
        <Link href={learnHref} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
          {labels.backToLearn}
        </Link>
        <Link href={homeHref} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
          {labels.backHome}
        </Link>
      </div>
    </div>
  )
}
