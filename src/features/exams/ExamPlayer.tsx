"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { Alert, Card, Progress, buttonClass, cx } from "@/ds"
import { format, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { useCountdown } from "@/lib/use-countdown"
import { formatCountdown } from "@/features/play/answers"
import { QuestionCard } from "@/features/play/QuestionCard"
import type { ExamAnswerResult, ExamProgress, ExamSession } from "./types"

export interface ExamPlayerProps {
  locale: Locale
  initial: ExamSession
  labels: Dictionary["exams"]
  playLabels: Dictionary["play"]
  answerAction: (locale: string, examId: string, questionId: string, answer: unknown) => Promise<ExamAnswerResult>
}

/**
 * Sitting an exam: one question after the other, without saying which answers were
 * right. Every answer is stored as it's sent, so a lost connection loses nothing.
 */
export function ExamPlayer({ locale, initial, labels: t, playLabels, answerAction }: ExamPlayerProps) {
  const [progress, setProgress] = useState<ExamProgress>({
    question: initial.currentQuestion,
    index: initial.currentQuestionIndex,
    remainingSeconds: initial.remainingSeconds,
    finished: initial.myStatus === "COMPLETED",
    coinsEarned: 0,
  })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const questionRef = useRef<HTMLDivElement>(null)
  const left = useCountdown(progress.remainingSeconds)
  const { question } = progress

  const submit = async (answer: unknown) => {
    if (!question || pending) return
    setPending(true)
    setError(null)
    const result = await answerAction(locale, initial.examId, question.questionId, answer)
    setPending(false)
    if (!result.ok) return setError(result.message)
    setProgress(result.progress)
    // The answered question is gone from the page: keyboard and screen reader users continue at the next one.
    questionRef.current?.focus()
  }

  const done = progress.finished || !question || left === 0
  return (
    <div className="flex max-w-2xl flex-col gap-4 pb-6">
      {done ? null : (
        <div className="sticky top-0 z-[1000] -mx-4 bg-surface px-4 py-2">
          <div className="flex items-baseline justify-between gap-3">
            <p className="body-sm text-ink-muted">{playLabels.timeLeft}</p>
            <p className={cx("h3 tabular-nums", left <= 60 ? "text-danger" : "text-ink")}>{formatCountdown(left)}</p>
          </div>
          <Progress
            value={progress.index}
            max={Math.max(1, initial.totalQuestions)}
            label={format(playLabels.questionOf, { current: progress.index + 1, total: initial.totalQuestions })}
          />
        </div>
      )}
      <p role="status" className={cx("body-sm text-ink-muted", (done || progress.index === initial.currentQuestionIndex) && "sr-only")}>
        {progress.index > initial.currentQuestionIndex ? format(t.lastSaved, { number: progress.index }) : ""}
      </p>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <div ref={questionRef} tabIndex={-1} className="outline-none">
        {done ? (
          <Card title={progress.finished ? t.sent : t.timeUp} description={progress.finished ? t.sentDesc : t.timeUpDesc}>
            <div className="flex flex-col gap-3">
              {progress.coinsEarned > 0 ? <p className="body text-success">{format(t.coins, { coins: progress.coinsEarned })}</p> : null}
              <Link href={`/${locale}/exams/${initial.examId}`} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
                {t.back}
              </Link>
            </div>
          </Card>
        ) : (
          <Card>
            <QuestionCard key={question.questionId} question={question} locale={locale} labels={playLabels} disabled={pending} onSubmit={submit} />
          </Card>
        )}
      </div>
    </div>
  )
}
