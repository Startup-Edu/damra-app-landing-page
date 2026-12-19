"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Alert, Button, Card, EmptyState, Progress, buttonClass } from "@/ds"
import { RichText } from "@/components/RichText"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { formatNumber, localizedText } from "@/lib/display"
import type { AnswerActionResult, AnswerResult, PlaySnapshot, PlaySummary, ServedQuestion } from "./types"
import { formatCountdown } from "./answers"
import { QuestionCard } from "./QuestionCard"
import { SummaryView } from "./SummaryView"

export interface QuizPlayerProps {
  locale: Locale
  initial: PlaySnapshot
  labels: Dictionary["play"]
  answerAction: (locale: string, sessionId: string, questionId: string, answer: unknown) => Promise<AnswerActionResult>
  learnHref: string
  homeHref: string
}

/**
 * The app's only client island: quiz state, countdown, grading feedback and the
 * post-game review. Data is fetched server-side; only this screen hydrates.
 */
export function QuizPlayer({ locale, initial, labels, answerAction, learnHref, homeHref }: QuizPlayerProps) {
  const [snapshot, setSnapshot] = useState<PlaySnapshot>(initial)
  const [question, setQuestion] = useState<ServedQuestion | null>(initial.currentQuestion)
  const [feedback, setFeedback] = useState<AnswerResult | null>(null)
  const [nextQuestion, setNextQuestion] = useState<ServedQuestion | null>(null)
  const [summary, setSummary] = useState<PlaySummary | null>(null)
  const [showSummary, setShowSummary] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [remaining, setRemaining] = useState(initial.remainingSeconds)
  const expired = remaining <= 0

  useEffect(() => {
    if (showSummary) return
    const timer = window.setInterval(() => setRemaining((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [showSummary])

  const submit = async (answer: unknown) => {
    if (!question || pending) return
    setPending(true)
    setError(null)
    const outcome = await answerAction(locale, snapshot.sessionId, question.questionId, answer)
    setPending(false)
    if (!outcome.ok) {
      setError(outcome.message)
      return
    }
    const data = outcome.data
    setFeedback(data.result)
    setSnapshot((current) => ({
      ...current,
      score: data.score,
      answeredCount: current.answeredCount + 1,
      correctCount: current.correctCount + (data.result.isCorrect ? 1 : 0),
    }))
    setNextQuestion(data.nextQuestion ?? null)
    if (data.completed && data.summary) setSummary(data.summary)
  }

  const advance = () => {
    if (summary) {
      setFeedback(null)
      setShowSummary(true)
      return
    }
    if (nextQuestion) {
      setQuestion(nextQuestion)
      setSnapshot((current) => ({ ...current, currentIndex: nextQuestion.index, total: nextQuestion.total, currentQuestion: nextQuestion }))
      setNextQuestion(null)
      setFeedback(null)
      setError(null)
      return
    }
    setError(labels.retry)
  }

  const explanation = feedback ? localizedText(locale, feedback.explanationEn, feedback.explanationKh) : ""

  if (showSummary && summary) {
    return <SummaryView summary={summary} locale={locale} labels={labels} learnHref={learnHref} homeHref={homeHref} />
  }

  return (
    <div className="flex flex-col gap-4 pb-6">
      <Card>
        <p className="caption text-ink-muted">{snapshot.packageTitle}</p>
        <div className="mt-2 flex items-start justify-between gap-3">
          <div>
            <p className="caption text-ink-muted">{labels.sessionTimer}</p>
            <p className="h3 tabular-nums text-ink">{formatCountdown(remaining)}</p>
          </div>
          <div className="text-right">
            <p className="caption text-ink-muted">{labels.score}</p>
            <p className="h3 tabular-nums text-ink">{formatNumber(snapshot.score, locale)}</p>
          </div>
        </div>
        <Progress
          className="mt-3"
          value={snapshot.answeredCount}
          max={Math.max(1, snapshot.total)}
          label={
            question
              ? format(labels.questionOf, { current: question.index + 1, total: question.total })
              : format(labels.questionOf, { current: snapshot.currentIndex, total: snapshot.total })
          }
        />
      </Card>

      {expired ? (
        <Card>
          <Alert tone="danger" title={labels.timeUp}>
            {labels.timeUpDesc}
          </Alert>
          <Link href={learnHref} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true }) + " mt-4"}>
            {labels.backToLearn}
          </Link>
        </Card>
      ) : !question ? (
        <EmptyState
          icon="inbox"
          title={labels.noActive}
          description={labels.noActiveDesc}
          action={
            <Link href={learnHref} className={buttonClass({ variant: "primary", size: "lg" })}>
              {labels.backToLearn}
            </Link>
          }
        />
      ) : (
        <>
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

          {feedback ? (
            <>
              <Alert tone={feedback.isCorrect ? "success" : "danger"} title={feedback.isCorrect ? labels.correct : labels.incorrect}>
                <p>
                  +{formatNumber(feedback.scoreEarned, locale)} · {format(labels.xpEarned, { xp: formatNumber(feedback.xpEarned, locale) })}
                </p>
                {explanation ? (
                  <div className="mt-1">
                    {labels.explanation}:
                    <RichText text={explanation} />
                  </div>
                ) : null}
              </Alert>
              <Button type="button" variant="primary" size="lg" fullWidth onClick={advance}>
                {summary ? labels.finish : labels.next}
              </Button>
            </>
          ) : null}
        </>
      )}
    </div>
  )
}
