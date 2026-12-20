import { Suspense } from "react"
import Link from "next/link"
import { unstable_rethrow } from "next/navigation"
import { Coins, Zap, Trophy, ArrowRight, BookOpen } from "lucide-react"
import { Alert, Avatar, Badge, Card, Progress, Skeleton, buttonClass } from "@/ds"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { Brand } from "@/components/Logo"
import { StatTile } from "@/components/StatTile"
import { optional } from "@/lib/action-utils"
import { formatNumber } from "@/lib/display"
import { getActiveSession, getHome, getMyExams, type HomeData } from "@/server/mobile"
import { ExamCard } from "@/features/exams/ExamCard"
import { FeaturedContestCard } from "@/features/contests/FeaturedContestCard"
import type { PlaySnapshot } from "@/features/play/types"

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-4 pt-2" aria-busy>
      <Skeleton height={96} />
      <div className="grid grid-cols-3 gap-2">
        <Skeleton height={72} />
        <Skeleton height={72} />
        <Skeleton height={72} />
      </div>
      <Skeleton height={140} />
      <Skeleton height={180} />
    </div>
  )
}

function ResumeCard({ active, locale, t }: { active: PlaySnapshot; locale: Locale; t: Dictionary }) {
  return (
    <Card title={t.home.resume} description={t.home.resumeDesc}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="body-sm font-medium text-ink">{active.packageTitle}</p>
          <Badge tone="brand">{t.home.quizZone}</Badge>
        </div>
        <Progress
          value={active.answeredCount}
          max={Math.max(1, active.total)}
          label={format(t.home.questionOf, { current: Math.min(active.answeredCount + 1, active.total), total: active.total })}
        />
        <Link href={`/${locale}/play/session`} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
          {t.home.resumeAction}
        </Link>
      </div>
    </Card>
  )
}

function ContinueCard({ data, locale, t }: { data: HomeData; locale: Locale; t: Dictionary }) {
  const item = data.continueLearning
  const href = item.categoryId ? `/${locale}/learn/${item.categoryId}` : `/${locale}/learn`
  return (
    <Card title={t.home.continueTitle} description={t.home.continueDesc}>
      <div className="flex flex-col gap-3">
        <div>
          <p className="body-sm font-medium text-ink">{item.packageTitle}</p>
          <p className="caption mt-1 text-ink-muted">
            {item.categoryName ?? t.learn.categories} · {t.home.level} {item.levelNumber}
          </p>
        </div>
        <Progress value={item.progressPercentage} label={t.home.overallProgress} />
        <Link href={href} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
          {t.home.browse}
        </Link>
      </div>
    </Card>
  )
}

async function HomeContent({ locale, t }: { locale: Locale; t: Dictionary }) {
  let home: HomeData
  let active: Awaited<ReturnType<typeof getActiveSession>>
  let exams: Awaited<ReturnType<typeof getMyExams>> | null
  try {
    ;[home, active, exams] = await Promise.all([getHome(locale), optional(getActiveSession(locale)), optional(getMyExams(locale))])
  } catch (error) {
    unstable_rethrow(error)
    return (
      <div className="pt-2">
        <Alert
          tone="danger"
          title={t.errors.generic}
          action={
            <Link href={`/${locale}`} className={buttonClass({ variant: "secondary", size: "sm" })}>
              {t.common.retry}
            </Link>
          }
        />
      </div>
    )
  }

  const nextExam = exams?.find((exam) => exam.myRegistration?.status !== "COMPLETED")
  const summary = home.userSummary

  return (
    <div className="flex flex-col gap-4 pt-2 pb-6">
      <Card>
        <div className="flex items-center gap-3">
          <Avatar name={summary.name} src={summary.avatar?.url} size={56} />
          <div className="min-w-0">
            <p className="h4 truncate text-ink">{format(t.home.greeting, { name: summary.name })}</p>
            <p className="body-sm text-ink-muted">{t.tagline}</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <StatTile
          label={t.home.coins}
          value={formatNumber(summary.coins, locale)}
          icon={<Coins size={16} aria-hidden />}
          tone="warning"
          href={`/${locale}/wallet`}
        />
        <StatTile label={t.home.xp} value={formatNumber(summary.xp, locale)} icon={<Zap size={16} aria-hidden />} tone="brand" />
        <StatTile
          label={t.home.rank}
          value={summary.rank ? `#${formatNumber(summary.rank, locale)}` : "—"}
          icon={<Trophy size={16} aria-hidden />}
          tone="success"
          href={`/${locale}/leaderboard`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
      {nextExam ? <ExamCard exam={nextExam} heading={t.home.nextExam} locale={locale} t={t} /> : null}

      {active?.currentQuestion ? <ResumeCard active={active} locale={locale} t={t} /> : <ContinueCard data={home} locale={locale} t={t} />}

      {home.featuredBattle ? (
        <FeaturedContestCard contest={home.featuredBattle} locale={locale} t={t} />
      ) : (
        <Card title={t.contests.title} description={t.contests.noContestsDesc}>
          <Link href={`/${locale}/contests`} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
            {t.contests.seeAll}
          </Link>
        </Card>
      )}

      <Card title={t.home.play} description={t.battles.createDesc}>
        <Link href={`/${locale}/battles/new`} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
          {t.battles.create}
        </Link>
      </Card>
      </div>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="h4 text-ink">{t.home.quizCollections}</h2>
          <Link href={`/${locale}/learn`} className="caption flex min-h-11 items-center gap-1 text-link">
            {t.home.seeAll}
            <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
        {home.quizCollection.length === 0 ? (
          <Card>
            <div className="flex items-center gap-3">
              <BookOpen size={24} className="text-ink-muted" aria-hidden />
              <div>
                <p className="body-sm font-medium text-ink">{t.home.noCollections}</p>
                <p className="caption text-ink-muted">{t.home.noCollectionsDesc}</p>
              </div>
            </div>
          </Card>
        ) : (
          <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {home.quizCollection.map((collection) => (
              <li key={collection.id}>
                <Link
                  href={`/${locale}/learn/${collection.id}`}
                  className="flex h-full flex-col justify-between gap-2 rounded-lg border border-line bg-surface-raised p-3 transition-colors hover:bg-surface-hover"
                >
                  <span className="body-sm font-medium text-ink">{collection.name}</span>
                  <span className="caption text-ink-muted">
                    {collection.subcategoriesCount} {t.learn.subcategories}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** Kept for 30 s on the device, so coming back is instant. Actions that change it call revalidatePath. */
export const unstable_dynamicStaleTime = 30

export default async function HomePage() {
  const { locale, t } = await getDictionary()
  return (
    <>
      {/* From tablet size up, the side menu shows the logo. */}
      <AppBar
        title={
          <>
            <Brand className="md:hidden" />
            <span className="max-md:hidden">{t.nav.home}</span>
          </>
        }
      />
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent locale={locale} t={t} />
      </Suspense>
    </>
  )
}
