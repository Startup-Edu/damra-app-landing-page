import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound, redirect, unstable_rethrow } from "next/navigation"
import { Skeleton } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { LoadError } from "@/components/LoadError"
import { ExamPlayer } from "@/features/exams/ExamPlayer"
import type { ExamSession } from "@/features/exams/types"
import { ApiError } from "@/lib/api-core"
import { getExamSession } from "@/server/mobile"
import { answerExamAction } from "../../actions"

type Params = Promise<{ lang: string; examId: string }>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.exams.title }
}

async function Content({ params, locale, t }: { params: Params; locale: Locale; t: Dictionary }) {
  const { examId } = await params
  const exam = `/${locale}/exams/${examId}`
  let session: ExamSession
  try {
    session = await getExamSession(locale, examId)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound()
    if (error instanceof ApiError && error.status === 403) redirect(exam)
    return <LoadError t={t} href={`${exam}/take`} />
  }
  // Not started yet, over, or finished: the exam page says which.
  if (!session.currentQuestion) redirect(exam)
  return <ExamPlayer locale={locale} initial={session} labels={t.exams} playLabels={t.play} answerAction={answerExamAction} />
}

export default async function TakeExamPage({ params }: { params: Params }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.exams.title} />
      <Suspense fallback={<Skeleton height={320} />}>
        <Content params={params} locale={locale} t={t} />
      </Suspense>
    </>
  )
}
