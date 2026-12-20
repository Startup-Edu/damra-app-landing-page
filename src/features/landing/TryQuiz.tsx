"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { Alert, Badge, Button, Card, Progress, buttonClass } from "@/ds"
import { QuestionCard } from "@/features/play/QuestionCard"
import { format, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { localizedText } from "@/lib/display"
import { SAMPLES, isSampleCorrect } from "./samples"

interface TryQuizProps {
  locale: Locale
  labels: Dictionary["play"]
  copy: Dictionary["landing"]["try"]
  typeNames: Dictionary["landing"]["types"]["names"]
}

/** The app's real question card with six sample questions. Runs in the browser; nothing is sent or saved. */
export function TryQuiz({ locale, labels, copy, typeNames }: TryQuizProps) {
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [result, setResult] = useState<boolean | null>(null)
  const panel = useRef<HTMLDivElement>(null)

  const total = SAMPLES.length
  const sample = SAMPLES[index]

  const goTo = (next: number) => {
    setIndex(next)
    setResult(null)
    // The pressed button is about to disappear: keep keyboard focus in the quiz.
    panel.current?.focus({ preventScroll: true })
  }

  return (
    <div ref={panel} tabIndex={-1} role="group" aria-label={copy.title} className="outline-none">
      <Card>
        {sample ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <Badge tone="brand" className="self-start">{typeNames[sample.question.questionType]}</Badge>
              <Progress value={index + (result === null ? 0 : 1)} max={total} label={format(labels.questionOf, { current: index + 1, total })} />
            </div>
            <QuestionCard
              key={sample.question.questionId}
              question={sample.question}
              locale={locale}
              labels={labels}
              disabled={result !== null}
              onSubmit={(answer) => {
                const ok = isSampleCorrect(sample, answer)
                setResult(ok)
                if (ok) setCorrect(correct + 1)
              }}
            />
            {result === null ? null : (
              <>
                <Alert tone={result ? "success" : "danger"} title={result ? labels.correct : labels.incorrect}>
                  {localizedText(locale, sample.explanationEn, sample.explanationKh)}
                </Alert>
                <Button variant="primary" size="lg" fullWidth onClick={() => goTo(index + 1)}>
                  {index + 1 === total ? labels.finish : labels.next}
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div role="status">
              <p className="h3 text-ink">{format(labels.correctCount, { correct, total })}</p>
              <p className="body mt-1 text-ink-muted">{copy.done}</p>
            </div>
            <Link href={`/${locale}/sign-up`} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
              {copy.signUp}
            </Link>
            <Button
              size="lg"
              fullWidth
              onClick={() => {
                setCorrect(0)
                goTo(0)
              }}
            >
              {copy.again}
            </Button>
          </div>
        )}
      </Card>
    </div>
  )
}
