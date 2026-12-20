import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { ChevronLeft, ChevronRight, Trophy } from "lucide-react"
import { Alert, Card, EmptyState, Skeleton, buttonClass } from "@/ds"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { LinkTabs } from "@/components/LinkTabs"
import { InitialsAvatar } from "@/components/InitialsAvatar"
import { formatNumber } from "@/lib/display"
import { getLeaderboard, type LeaderboardData, type RankingType } from "@/server/mobile"

const PERIODS: Array<{ key: RankingType; label: "weekly" | "monthly" | "allTime" }> = [
  { key: "weekly", label: "weekly" },
  { key: "monthly", label: "monthly" },
  { key: "global", label: "allTime" },
]

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.leaderboard.title }
}

function pageFrom(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw
  const page = Number(value)
  return Number.isInteger(page) && page > 0 ? page : 1
}

function LeaderboardSkeleton() {
  return (
    <div className="flex flex-col gap-3 pt-2" aria-busy>
      <Skeleton height={110} />
      <Skeleton height={64} />
      <Skeleton height={64} />
      <Skeleton height={64} />
    </div>
  )
}

function Pager({ data, type, locale, t }: { data: LeaderboardData; type: RankingType; locale: Locale; t: Dictionary }) {
  if (data.first && data.last) return null
  return (
    <nav className="flex items-center justify-between gap-2 pt-1" aria-label={t.leaderboard.title}>
      {data.first ? (
        <span className="ds-btn ds-btn--secondary ds-btn--md pointer-events-none opacity-50">{t.leaderboard.previous}</span>
      ) : (
        <Link href={`/${locale}/leaderboard?type=${type}&page=${data.pageNumber - 1}`} className={buttonClass({ variant: "secondary" })}>
          <ChevronLeft size={16} aria-hidden /> {t.leaderboard.previous}
        </Link>
      )}
      <span className="caption text-ink-muted">{format(t.leaderboard.pageOf, { page: data.pageNumber, total: data.totalPages })}</span>
      {data.last ? (
        <span className="ds-btn ds-btn--secondary ds-btn--md pointer-events-none opacity-50">{t.leaderboard.next}</span>
      ) : (
        <Link href={`/${locale}/leaderboard?type=${type}&page=${data.pageNumber + 1}`} className={buttonClass({ variant: "secondary" })}>
          {t.leaderboard.next} <ChevronRight size={16} aria-hidden />
        </Link>
      )}
    </nav>
  )
}

async function Content({ searchParams, locale, t }: { searchParams: Promise<Record<string, string | string[] | undefined>>; locale: Locale; t: Dictionary }) {
  const query = await searchParams
  const page = pageFrom(query.page)
  const type = PERIODS.find((period) => period.key === query.type)?.key ?? "weekly"

  let data: LeaderboardData
  try {
    data = await getLeaderboard(locale, type, page)
  } catch (error) {
    unstable_rethrow(error)
    return (
      <div className="pt-2">
        <Alert
          tone="danger"
          title={t.errors.generic}
          action={
            <Link href={`/${locale}/leaderboard`} className={buttonClass({ variant: "secondary", size: "sm" })}>
              {t.common.retry}
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="flex max-w-3xl flex-col gap-3 pt-2 pb-6">
      <LinkTabs
        label={t.leaderboard.title}
        active={type}
        items={PERIODS.map(({ key, label }) => ({ key, label: t.leaderboard[label], href: `/${locale}/leaderboard?type=${key}` }))}
      />
      <Card>
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-warning-soft text-warning">
            <Trophy size={24} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="caption text-ink-muted">{t.leaderboard.yourRank}</p>
            <p className="h3 text-ink">{data.userRank.rank === null ? t.leaderboard.noRank : `#${formatNumber(data.userRank.rank, locale)}`}</p>
          </div>
          <div className="text-right">
            <p className="caption text-ink-muted">{t.leaderboard.score}</p>
            <p className="body font-medium tabular-nums text-ink">{formatNumber(data.userRank.totalScore, locale)}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-md bg-surface-sunken p-2">
            <p className="caption text-ink-muted">{t.leaderboard.coins}</p>
            <p className="body-sm font-medium text-ink">{formatNumber(data.userRank.coins, locale)}</p>
          </div>
          <div className="rounded-md bg-surface-sunken p-2">
            <p className="caption text-ink-muted">{t.leaderboard.xp}</p>
            <p className="body-sm font-medium text-ink">{formatNumber(data.userRank.xp, locale)}</p>
          </div>
        </div>
      </Card>

      {data.empty ? (
        <Card>
          <EmptyState icon="inbox" title={type === "global" ? t.leaderboard.empty : t.leaderboard.emptyPeriod} description={t.leaderboard.emptyDesc} />
        </Card>
      ) : (
        <Card>
          <ol className="flex flex-col gap-1">
            {data.items.map((entry) => (
              <li key={entry.userId} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                <span className="caption w-7 shrink-0 text-center tabular-nums text-ink-muted">#{entry.rank}</span>
                <InitialsAvatar name={entry.name} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="body-sm truncate font-medium text-ink">{entry.name}</p>
                  <p className="caption text-ink-muted">
                    {entry.quizzesPlayed} {entry.quizzesPlayed === 1 ? t.leaderboard.quiz : t.leaderboard.quizzes} · {formatNumber(entry.xp, locale)} XP
                  </p>
                </div>
                <div className="text-right">
                  <p className="body-sm font-medium tabular-nums text-ink">{formatNumber(entry.totalScore, locale)}</p>
                  <p className="caption text-ink-muted">{t.leaderboard.score}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Pager data={data} type={type} locale={locale} t={t} />
    </div>
  )
}

/** Kept for 30 s on the device, so coming back is instant. Actions that change it call revalidatePath. */
export const unstable_dynamicStaleTime = 30

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.leaderboard.title} />
      <Suspense fallback={<LeaderboardSkeleton />}>
        <Content searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </>
  )
}
