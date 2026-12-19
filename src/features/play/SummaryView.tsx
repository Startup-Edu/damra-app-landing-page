import Link from "next/link"
import { Badge, Card, buttonClass } from "@/ds"
import { RichText } from "@/components/RichText"
import { format } from "@/i18n/config"
import { formatNumber, localizedText } from "@/lib/display"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import type { PlaySummary } from "./types"
import { describeAnswer } from "./answers"

interface SummaryViewProps {
  summary: PlaySummary
  locale: Locale
  labels: Dictionary["play"]
  learnHref: string
  homeHref: string
}

/** Post-game score + full answer review (only revealed after completion). */
export function SummaryView({ summary, locale, labels, learnHref, homeHref }: SummaryViewProps) {
  const answerLabels = { trueLabel: labels.true, falseLabel: labels.false }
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

      {summary.review.length > 0 ? (
        <Card title={labels.review} description={labels.reviewDesc}>
          <ol className="flex flex-col gap-4">
            {summary.review.map((item) => {
              const explanation = localizedText(locale, item.explanationEn, item.explanationKh)
              return (
                <li key={`${item.index}-${item.questionId}`} className="border-b border-line pb-4 last:border-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="body-sm flex min-w-0 gap-1 font-medium text-ink">
                      <span>{item.index + 1}.</span>
                      <RichText text={localizedText(locale, item.questionTextEn, item.questionTextKh)} />
                    </div>
                    <Badge tone={item.isCorrect ? "success" : "danger"}>{item.isCorrect ? labels.correct : labels.incorrect}</Badge>
                  </div>
                  <p className="caption mt-2 text-ink-muted">
                    {labels.yourAnswer}: <RichText inline text={describeAnswer(item.questionType, item.content, item.userAnswer, locale, answerLabels)} />
                  </p>
                  {!item.isCorrect ? (
                    <p className="caption mt-1 text-ink-muted">
                      {labels.correctAnswer}: <RichText inline text={describeAnswer(item.questionType, item.content, item.correctAnswer, locale, answerLabels)} />
                    </p>
                  ) : null}
                  {explanation ? (
                    <div className="caption mt-1 text-ink-subtle">
                      {labels.explanation}:
                      <RichText text={explanation} />
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ol>
        </Card>
      ) : null}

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
