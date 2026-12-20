import { Badge, Card } from "@/ds"
import { RichText } from "@/components/RichText"
import { localizedText } from "@/lib/display"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import type { ReviewItem } from "./types"
import { describeAnswer } from "./answers"

/** Every question with the player's answer, the right one and the explanation: after a quiz, in the history, and for published exams. */
export function ReviewList({ review, locale, labels }: { review: ReviewItem[]; locale: Locale; labels: Dictionary["play"] }) {
  const answerLabels = { trueLabel: labels.true, falseLabel: labels.false }
  if (review.length === 0) return null
  return (
    <Card title={labels.review} description={labels.reviewDesc}>
      <ol className="flex flex-col gap-4">
        {review.map((item) => {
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
  )
}
