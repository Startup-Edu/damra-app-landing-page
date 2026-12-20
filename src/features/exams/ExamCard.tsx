import Link from "next/link"
import { Badge, Card, buttonClass } from "@/ds"
import { format, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { formatApiDate } from "@/lib/display"
import { examBadge } from "./labels"
import type { ExamSummary } from "./types"

/** An exam in a list, or on Home under `heading`. */
export function ExamCard({ exam, heading, locale, t }: { exam: ExamSummary; heading?: string; locale: Locale; t: Dictionary }) {
  const badge = examBadge(exam.status, t)
  const running = exam.status === "IN_PROGRESS" && !!exam.myRegistration
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {heading ? <p className="caption text-ink-muted">{heading}</p> : null}
          <p className="body font-medium text-ink">{exam.title}</p>
          <p className="caption mt-1 text-ink-muted">
            {formatApiDate(exam.startAt, locale, true)} · {format(t.contests.minutes, { count: exam.timeLimitMinutes })} ·{" "}
            {format(t.learn.questions, { count: exam.questionsCount })}
          </p>
        </div>
        <Badge tone={badge.tone}>{badge.text}</Badge>
      </div>
      <Link
        href={`/${locale}/exams/${exam.examId}`}
        className={buttonClass({ variant: running ? "primary" : "secondary", size: "lg", fullWidth: true }) + " mt-3"}
      >
        {t.exams.open}
      </Link>
    </Card>
  )
}
