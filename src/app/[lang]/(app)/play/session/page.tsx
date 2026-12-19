import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { Alert, Card, EmptyState, Skeleton, buttonClass } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { QuizPlayer } from "@/features/play/QuizPlayer"
import { getActiveSession } from "@/server/mobile"
import { answerQuestionAction } from "../actions"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.play.title }
}

function SessionSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy>
      <Skeleton height={110} />
      <Skeleton height={260} />
      <Skeleton height={48} />
    </div>
  )
}

async function SessionContent({ locale, t }: { locale: Locale; t: Dictionary }) {
  let active: Awaited<ReturnType<typeof getActiveSession>>
  try {
    active = await getActiveSession(locale)
  } catch (error) {
    unstable_rethrow(error)
    return (
      <div className="pt-2">
        <Alert
          tone="danger"
          title={t.errors.generic}
          action={
            <Link href={`/${locale}/play/session`} className={buttonClass({ variant: "secondary", size: "sm" })}>
              {t.common.retry}
            </Link>
          }
        />
      </div>
    )
  }

  if (!active || !active.currentQuestion) {
    return (
      <Card>
        <EmptyState
          icon="inbox"
          title={t.play.noActive}
          description={t.play.noActiveDesc}
          action={
            <Link href={`/${locale}/learn`} className={buttonClass({ variant: "primary", size: "lg" })}>
              {t.play.backToLearn}
            </Link>
          }
        />
      </Card>
    )
  }

  return (
    <QuizPlayer
      locale={locale}
      initial={active}
      labels={t.play}
      answerAction={answerQuestionAction}
      learnHref={`/${locale}/learn`}
      homeHref={`/${locale}`}
    />
  )
}

export default async function PlaySessionPage() {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.play.title} actions={<Link href={`/${locale}/learn`} className="caption text-link">{t.play.backToLearn}</Link>} />
      <Suspense fallback={<SessionSkeleton />}>
        <SessionContent locale={locale} t={t} />
      </Suspense>
    </>
  )
}
