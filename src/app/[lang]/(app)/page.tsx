import { Suspense } from "react"
import Link from "next/link"
import { unstable_rethrow } from "next/navigation"
import { Coins, Zap, Trophy, ArrowRight, BookOpen } from "lucide-react"
import { Alert, Badge, Card, Progress, Skeleton, buttonClass } from "@/ds"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { InitialsAvatar } from "@/components/InitialsAvatar"
import { StatTile } from "@/components/StatTile"
import { formatNumber } from "@/lib/display"
import { getActiveSession, getHome, type HomeData } from "@/server/mobile"
import { FeaturedContestCard } from "@/features/contests/FeaturedContestCard"
import type { PlaySnapshot } from "@/features/play/types"

async function optional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise
  } catch (error) {
    unstable_rethrow(error)
    return null
  }
}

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
  try {
    home = await getHome(locale)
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

  const active = await optional(getActiveSession(locale))
  const summary = home.userSummary

  return (
    <div className="flex flex-col gap-4 pt-2">
      <Card>
        <div className="flex items-center gap-3">
          <InitialsAvatar name={summary.name} size={56} />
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
          value={`#${formatNumber(summary.rank, locale)}`}
          icon={<Trophy size={16} aria-hidden />}
          tone="success"
          href={`/${locale}/leaderboard`}
        />
      </div>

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

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="h4 text-ink">{t.home.quizCollections}</h2>
          <Link href={`/${locale}/learn`} className="caption flex items-center gap-1 text-link">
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
          <ul className="grid grid-cols-2 gap-2">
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

export default async function HomePage() {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.appName} />
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent locale={locale} t={t} />
      </Suspense>
    </>
  )
}
