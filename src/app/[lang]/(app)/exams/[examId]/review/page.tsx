import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound, redirect, unstable_rethrow } from "next/navigation"
import { Card, Skeleton } from "@/ds"
import { format, type Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { LoadError } from "@/components/LoadError"
import type { ExamReview } from "@/features/exams/types"
import { ReviewList } from "@/features/play/ReviewList"
import { ApiError } from "@/lib/api-core"
import { formatApiDate, formatNumber } from "@/lib/display"
import { getExamReview } from "@/server/mobile"

type Params = Promise<{ lang: string; examId: string }>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.exams.result }
}

async function Content({ params, locale, t }: { params: Params; locale: Locale; t: Dictionary }) {
  const { examId } = await params
  const exam = `/${locale}/exams/${examId}`
  let data: ExamReview
  try {
    data = await getExamReview(locale, examId)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound()
    // Not published yet, or not this student's exam.
    if (error instanceof ApiError && (error.status === 409 || error.status === 403)) redirect(exam)
    return <LoadError t={t} href={`${exam}/review`} />
  }
  const mine = data.myRegistration
  return (
    <div className="flex flex-col gap-4">
      <Card title={data.title} description={formatApiDate(data.startAt, locale, true)}>
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-md bg-surface-sunken p-3">
            <dt className="caption text-ink-muted">{t.contests.score}</dt>
            <dd className="h3 tabular-nums text-ink">
              {formatNumber(mine?.score ?? 0, locale)}/{formatNumber(data.review.length, locale)}
            </dd>
          </div>
          <div className="rounded-md bg-surface-sunken p-3">
            <dt className="caption text-ink-muted">{t.exams.place}</dt>
            <dd className="h3 tabular-nums text-ink">
              {mine?.rank ? format(t.exams.placeOf, { rank: formatNumber(mine.rank, locale), total: formatNumber(data.totalRanked, locale) }) : "—"}
            </dd>
          </div>
        </dl>
      </Card>
      <ReviewList review={data.review} locale={locale} labels={t.play} />
    </div>
  )
}

export default async function ExamReviewPage({ params }: { params: Params }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.exams.result} back={{ href: `/${locale}/me/history?type=exam`, label: t.history.title }} />
      <div className="max-w-3xl pt-2 pb-6">
        <Suspense fallback={<Skeleton height={320} />}>
          <Content params={params} locale={locale} t={t} />
        </Suspense>
      </div>
    </>
  )
}
