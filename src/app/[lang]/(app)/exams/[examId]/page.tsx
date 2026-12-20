import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { notFound, unstable_rethrow } from "next/navigation"
import { Badge, Button, Card, Skeleton, TextField, buttonClass } from "@/ds"
import { format, type Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { LoadError } from "@/components/LoadError"
import { ExamCountdown } from "@/features/exams/ExamCountdown"
import { examBadge, examStep } from "@/features/exams/labels"
import type { ExamDetail } from "@/features/exams/types"
import { ApiError } from "@/lib/api-core"
import { formatApiDate, formatNumber } from "@/lib/display"
import { LiveQueries } from "@/lib/live"
import { getExam } from "@/server/mobile"
import { examNameAction, registerExamAction } from "../actions"

type Props = { params: Promise<{ lang: string; examId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.exams.title }
}

/** The one thing to do now: sign up, give a name, wait, sit the exam, or see the result. */
function Step({ exam, locale, t }: { exam: ExamDetail; locale: Locale; t: Dictionary }) {
  const page = `/${locale}/exams/${exam.examId}`
  const big = buttonClass({ variant: "primary", size: "lg", fullWidth: true })
  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="examId" value={exam.examId} />
    </>
  )
  switch (examStep(exam)) {
    case "signUp":
      return (
        <Card>
          <form action={registerExamAction}>
            {hidden}
            <Button type="submit" variant="primary" size="lg" fullWidth>
              {t.exams.signUp}
            </Button>
          </form>
        </Card>
      )
    case "late":
      return (
        <Card title={t.exams.status.IN_PROGRESS} description={t.exams.notOpen}>
          <Link href={`/${locale}/exams/join`} className={big}>
            {t.exams.enterCode}
          </Link>
        </Card>
      )
    case "name":
      return (
        <Card title={t.exams.signedUp} description={t.exams.nameNeeded}>
          <form action={examNameAction} className="flex flex-col gap-4">
            {hidden}
            <TextField
              name="fullName"
              label={t.exams.fullName}
              hint={t.exams.fullNameHint}
              autoComplete="name"
              minLength={2}
              maxLength={100}
              required
              size="lg"
            />
            <Button type="submit" variant="primary" size="lg" fullWidth>
              {t.exams.saveName}
            </Button>
          </form>
        </Card>
      )
    case "wait":
      return (
        <Card>
          <LiveQueries>
            <ExamCountdown locale={locale} examId={exam.examId} startAt={exam.startAt} seconds={exam.countdownSeconds} t={t} />
          </LiveQueries>
        </Card>
      )
    case "sit":
      return (
        <Card title={t.exams.status.IN_PROGRESS} description={t.exams.rules}>
          <Link href={`${page}/take`} className={big}>
            {exam.myRegistration?.status === "IN_PROGRESS" ? t.exams.continue : t.exams.start}
          </Link>
        </Card>
      )
    case "result":
      return (
        <Card title={t.exams.result}>
          <p className="h1 tabular-nums text-ink">
            {formatNumber(exam.myRegistration?.score ?? 0, locale)}/{formatNumber(exam.questionsCount, locale)}
          </p>
          <Link href={`${page}/review`} className={big + " mt-4"}>
            {t.exams.review}
          </Link>
        </Card>
      )
    case "sent":
      return <Card title={t.exams.sent} description={t.exams.sentDesc} />
    case "missed":
      return <Card title={t.exams.over} description={t.exams.missed} />
    case "over":
      return <Card title={t.exams.over} />
    case "cancelled":
      return <Card title={t.exams.cancelled} />
  }
}

async function Content({ params, searchParams, locale, t }: Props & { locale: Locale; t: Dictionary }) {
  const { examId } = await params
  const query = await searchParams
  let exam: ExamDetail
  try {
    exam = await getExam(locale, examId)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound()
    return <LoadError t={t} href={`/${locale}/exams/${examId}`} />
  }
  const badge = examBadge(exam.status, t)
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <h2 className="h3 min-w-0 text-ink">{exam.title}</h2>
          <Badge tone={badge.tone}>{badge.text}</Badge>
        </div>
        {exam.description ? <p className="body-sm mt-2 text-ink-muted">{exam.description}</p> : null}
        <ul className="body-sm mt-3 flex flex-col gap-1 text-ink-muted">
          <li>{format(t.contests.starts, { date: formatApiDate(exam.startAt, locale, true) })}</li>
          <li>{format(t.contests.ends, { date: formatApiDate(exam.endAt, locale, true) })}</li>
          <li>
            {format(t.learn.questions, { count: exam.questionsCount })} · {format(t.contests.minutes, { count: exam.timeLimitMinutes })}
          </li>
          <li>{format(t.exams.students, { count: exam.registeredCount })}</li>
        </ul>
      </Card>
      <div className="flex flex-col gap-4">
        <FlashNotice code={query.flash ?? query.error} t={t} />
        <Step exam={exam} locale={locale} t={t} />
      </div>
    </div>
  )
}

export default async function ExamPage({ params, searchParams }: Props) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.exams.title} back={{ href: `/${locale}/compete`, label: t.nav.compete }} />
      <div className="pt-2 pb-6">
        <Suspense fallback={<Skeleton height={280} />}>
          <Content params={params} searchParams={searchParams} locale={locale} t={t} />
        </Suspense>
      </div>
    </>
  )
}
