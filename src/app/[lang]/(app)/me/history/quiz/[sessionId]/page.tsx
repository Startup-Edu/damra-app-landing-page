import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound, unstable_rethrow } from "next/navigation"
import { Card, Skeleton } from "@/ds"
import { getDictionary } from "@/i18n/dictionaries"
import { format, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { LoadError } from "@/components/LoadError"
import { ReviewList } from "@/features/play/ReviewList"
import { ApiError } from "@/lib/api-core"
import { formatApiDate, formatNumber } from "@/lib/display"
import { getQuizReview, type QuizReview } from "@/server/mobile"

type Params = Promise<{ lang: string; sessionId: string }>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.play.review }
}

async function Content({ params, locale, t }: { params: Params; locale: Locale; t: Dictionary }) {
  const { sessionId } = await params
  let quiz: QuizReview
  try {
    quiz = await getQuizReview(locale, sessionId)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound()
    return <LoadError t={t} href={`/${locale}/me/history/quiz/${sessionId}`} />
  }
  return (
    <div className="flex flex-col gap-4">
      <Card title={quiz.title ?? t.play.title} description={formatApiDate(quiz.finishedAt, locale, true)}>
        <p className="h3 text-ink">{format(t.play.correctCount, { correct: formatNumber(quiz.correctCount, locale), total: formatNumber(quiz.totalQuestions, locale) })}</p>
        <p className="body-sm text-ink-muted">{format(t.play.completedDesc, { score: formatNumber(quiz.score, locale) })}</p>
      </Card>
      <ReviewList review={quiz.review} locale={locale} labels={t.play} />
    </div>
  )
}

export default async function QuizReviewPage({ params }: { params: Params }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.play.review} back={{ href: `/${locale}/me/history`, label: t.history.title }} />
      <div className="max-w-3xl pt-2 pb-6">
        <Suspense fallback={<Skeleton height={320} />}>
          <Content params={params} locale={locale} t={t} />
        </Suspense>
      </div>
    </>
  )
}
