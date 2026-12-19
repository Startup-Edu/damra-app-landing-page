"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Alert, Button, Card, EmptyState, Progress, buttonClass } from "@/ds"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { formatNumber } from "@/lib/display"
import { formatCountdown } from "@/features/play/answers"
import { QuestionCard } from "@/features/play/QuestionCard"
import type { ServedQuestion } from "@/features/play/types"
import type { ContestAnswerActionResult, ContestSession } from "./types"

export interface ContestPlayerProps {
  locale: Locale
  initial: ContestSession
  labels: Dictionary["play"]
  contestLabels: Dictionary["contests"]
  answerAction: (locale: string, contestId: string, questionId: string, answer: unknown) => Promise<ContestAnswerActionResult>
  contestHref: string
}

/**
 * Contest attempt island. It deliberately does not reuse QuizPlayer: contest
 * answers expose only correctness/score (no per-question explanation), the
 * timer is the attempt deadline, and finishing returns to the contest result.
 */
export function ContestPlayer({ locale, initial, labels, contestLabels, answerAction, contestHref }: ContestPlayerProps) {
  const [question, setQuestion] = useState<ServedQuestion | null>(initial.currentQuestion)
  const [nextQuestion, setNextQuestion] = useState<ServedQuestion | null>(null)
  const [score, setScore] = useState(initial.score)
  const [index, setIndex] = useState(initial.currentQuestionIndex)
  const [remaining, setRemaining] = useState(initial.remainingSeconds)
  const [feedback, setFeedback] = useState<boolean | null>(null)
  const [finished, setFinished] = useState(initial.myStatus === "COMPLETED" || !initial.currentQuestion)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [timeUp, setTimeUp] = useState(false)
  const expired = remaining <= 0 || timeUp
  const total = Math.max(1, initial.totalQuestions)

  useEffect(() => {
    if (finished || expired) return
    const timer = window.setInterval(() => setRemaining((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [expired, finished])

  const submit = async (answer: unknown) => {
    if (!question || pending || feedback !== null) return
    setPending(true)
    setError(null)
    const outcome = await answerAction(locale, initial.contestId, question.questionId, answer)
    setPending(false)
    if (!outcome.ok) {
      if (outcome.code === "time-up") setTimeUp(true)
      setError(outcome.message)
      return
    }
    const data = outcome.data
    setFeedback(data.isCorrect)
    setScore(data.score)
    setIndex(data.currentQuestionIndex)
    setNextQuestion(data.nextQuestion ?? null)
    if (typeof data.remainingSeconds === "number") setRemaining(Math.max(0, data.remainingSeconds))
    if (data.isFinished) setFinished(true)
  }

  const advance = () => {
    if (finished) return
    if (!nextQuestion) {
      setError(labels.retry)
      return
    }
    setQuestion(nextQuestion)
    setIndex(nextQuestion.index)
    setNextQuestion(null)
    setFeedback(null)
    setError(null)
  }

  if (expired) {
    return (
      <div className="flex flex-col gap-4 pb-6">
        <Card>
          <Alert tone="danger" title={contestLabels.timeUp}>
            {contestLabels.timeUpDesc}
          </Alert>
          <Link href={contestHref} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true }) + " mt-4"}>
            {contestLabels.backToContest}
          </Link>
        </Card>
      </div>
    )
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-4 pb-6">
        <Card>
          <p className="caption text-ink-muted">{contestLabels.score}</p>
          <p className="h2 tabular-nums text-ink">{formatNumber(score, locale)}</p>
          <p className="body-sm mt-1 text-ink-muted">
            {format(contestLabels.correctOf, { score: formatNumber(score, locale), total: formatNumber(initial.totalQuestions, locale) })}
          </p>
          <Link href={contestHref} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true }) + " mt-4"}>
            {contestLabels.viewResult}
          </Link>
        </Card>
      </div>
    )
  }

  if (!question) {
    return (
      <Card>
        <EmptyState
          icon="inbox"
          title={contestLabels.timeUp}
          description={contestLabels.timeUpDesc}
          action={
            <Link href={contestHref} className={buttonClass({ variant: "primary", size: "lg" })}>
              {contestLabels.backToContest}
            </Link>
          }
        />
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4 pb-6">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="caption text-ink-muted">{contestLabels.timeLeft}</p>
            <p className="h3 tabular-nums text-ink">{formatCountdown(remaining)}</p>
          </div>
          <div className="text-right">
            <p className="caption text-ink-muted">{contestLabels.score}</p>
            <p className="h3 tabular-nums text-ink">{formatNumber(score, locale)}</p>
          </div>
        </div>
        <Progress
          className="mt-3"
          value={index}
          max={total}
          label={format(labels.questionOf, { current: Math.min(index + 1, total), total })}
        />
      </Card>

      <Card>
        <QuestionCard
          key={question.questionId}
          question={question}
          locale={locale}
          labels={labels}
          disabled={pending || feedback !== null}
          onSubmit={submit}
        />
      </Card>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      {feedback !== null ? (
        <>
          <Alert tone={feedback ? "success" : "danger"} title={feedback ? labels.correct : labels.incorrect}>
            <p>
              {contestLabels.score}: {formatNumber(score, locale)}
            </p>
          </Alert>
          <Button type="button" variant="primary" size="lg" fullWidth onClick={advance}>
            {labels.next}
          </Button>
        </>
      ) : null}
    </div>
  )
}

