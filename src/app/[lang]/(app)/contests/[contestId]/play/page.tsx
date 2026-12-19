import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { notFound, unstable_rethrow } from "next/navigation"
import { Alert, Card, EmptyState, Skeleton, buttonClass } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { ApiError } from "@/lib/api-core"
import { ContestPlayer } from "@/features/contests/ContestPlayer"
import { getContestSession } from "@/server/mobile"
import type { ContestSession } from "@/features/contests/types"
import { contestAnswerAction } from "../../actions"

type PlayPageProps = { params: Promise<{ lang: string; contestId: string }> }

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.contests.title }
}

function PlaySkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy>
      <Skeleton height={110} />
      <Skeleton height={280} />
    </div>
  )
}

function SessionState({ session, locale, t }: { session: ContestSession; locale: Locale; t: Dictionary }) {
  const finished = session.myStatus === "COMPLETED"
  return (
    <Card>
      <EmptyState
        icon="inbox"
        title={finished ? t.contests.myResult : t.contests.notStarted}
        description={finished ? t.contests.resultReady : t.contests.joinHint}
        action={
          <Link href={`/${locale}/contests/${session.contestId}`} className={buttonClass({ variant: "primary", size: "lg" })}>
            {finished ? t.contests.viewResult : t.contests.backToContest}
          </Link>
        }
      />
    </Card>
  )
}

async function Content({ params, locale, t }: PlayPageProps & { locale: Locale; t: Dictionary }) {
  const { contestId } = await params
  const contestHref = `/${locale}/contests/${contestId}`

  let session: ContestSession
  try {
    session = await getContestSession(locale, contestId)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && error.status === 404) notFound()
    const message =
      error instanceof ApiError && error.status === 403
        ? t.contests.joinHint
        : error instanceof ApiError && error.status === 409
          ? t.contests.closed
          : t.errors.generic
    return (
      <div className="flex flex-col gap-3 pt-2">
        <Alert tone="danger" title={t.errors.generic}>
          {message}
        </Alert>
        <Link href={contestHref} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
          {t.contests.backToContest}
        </Link>
      </div>
    )
  }

  if (!session.currentQuestion) {
    return <SessionState session={session} locale={locale} t={t} />
  }

  return (
    <ContestPlayer
      locale={locale}
      initial={session}
      labels={t.play}
      contestLabels={t.contests}
      answerAction={contestAnswerAction}
      contestHref={contestHref}
    />
  )
}

export default async function ContestPlayPage({ params }: PlayPageProps) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.contests.title} actions={<Link href={`/${locale}/contests`} className="caption text-link">{t.common.back}</Link>} />
      <Suspense fallback={<PlaySkeleton />}>
        <Content params={params} locale={locale} t={t} />
      </Suspense>
    </>
  )
}
