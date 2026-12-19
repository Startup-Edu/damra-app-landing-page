import { Suspense, type ReactNode } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { notFound, unstable_rethrow } from "next/navigation"
import { ArrowRight, ChevronLeft, Clock, Coins, Trophy, Users } from "lucide-react"
import { Alert, Badge, Button, Card, EmptyState, Skeleton, buttonClass } from "@/ds"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { ApiError } from "@/lib/api-core"
import { formatApiDate, formatNumber } from "@/lib/display"
import { getContest, getContestLeaderboard, getContestResult } from "@/server/mobile"
import type { ContestDetail, ContestLeaderboard, ContestResult } from "@/features/contests/types"
import {
  contestAction,
  contestActionHref,
  contestActionLabel,
  contestBadge,
  contestResultAvailable,
} from "@/features/contests/labels"
import { joinContestAction } from "../actions"

type ContestPageProps = {
  params: Promise<{ lang: string; contestId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.contests.title }
}

async function optional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise
  } catch (error) {
    unstable_rethrow(error)
    return null
  }
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-3 pt-2" aria-busy>
      <Skeleton height={110} />
      <Skeleton height={130} />
      <Skeleton height={180} />
    </div>
  )
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-md bg-surface-sunken p-2">
      <p className="caption flex items-center gap-1 text-ink-muted">
        {icon}
        {label}
      </p>
      <p className="body-sm mt-1 font-medium text-ink">{value}</p>
    </div>
  )
}

function MyResult({ result, locale, t }: { result: ContestResult; locale: Locale; t: Dictionary }) {
  return (
    <Card title={t.contests.myResult}>
      <div className="grid grid-cols-3 gap-2" id="result">
        <Stat icon={<Trophy size={14} aria-hidden />} label={t.contests.rank} value={result.rank ? `#${formatNumber(result.rank, locale)}` : "—"} />
        <Stat icon={<Coins size={14} aria-hidden />} label={t.contests.score} value={formatNumber(result.score, locale)} />
        <Stat
          icon={<Clock size={14} aria-hidden />}
          label={t.contests.prize}
          value={result.prizeCoins === null ? "—" : formatNumber(result.prizeCoins, locale)}
        />
      </div>
      <p className="caption mt-3 text-ink-muted">
        {format(t.contests.correctOf, { score: formatNumber(result.score, locale), total: formatNumber(result.totalQuestions, locale) })}
      </p>
      {result.final ? null : <p className="caption mt-1 text-ink-subtle">{t.contests.liveStandings}</p>}
    </Card>
  )
}

function Leaderboard({ data, locale, t }: { data: ContestLeaderboard; locale: Locale; t: Dictionary }) {
  return (
    <Card title={t.contests.leaderboard}>
      {data.entries.length === 0 ? (
        <EmptyState icon="inbox" title={t.contests.noScores} description={t.contests.noScoresDesc} />
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {data.entries.map((row, index) => (
            <li key={`${index}-${row.rank}-${row.name ?? "player"}`} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <span className="caption w-7 tabular-nums text-ink-muted">#{row.rank}</span>
              <span className="body-sm min-w-0 flex-1 truncate text-ink">
                {row.isMe ? t.contests.you : row.name ?? "—"}
              </span>
              <span className="body-sm tabular-nums text-ink">{formatNumber(row.score, locale)}</span>
              {row.prizeCoins !== null ? (
                <span className="caption tabular-nums text-success">+{formatNumber(row.prizeCoins, locale)}</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}


async function Content({ params, searchParams, locale, t }: ContestPageProps & { locale: Locale; t: Dictionary }) {
  const { contestId } = await params
  const query = await searchParams

  let contest: ContestDetail
  try {
    contest = await getContest(locale, contestId)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && error.status === 404) notFound()
    return (
      <div className="flex flex-col gap-3 pt-2">
        <FlashNotice code={query.error} t={t} />
        <Alert tone="danger" title={t.errors.generic}>
          {t.common.retry}
        </Alert>
      </div>
    )
  }

  // A joined row exists before the attempt starts; only a finished attempt (or
  // an ended contest) has a meaningful result to show.
  const [leaderboard, result] = await Promise.all([
    optional(getContestLeaderboard(locale, contestId)),
    contestResultAvailable(contest) ? optional(getContestResult(locale, contestId)) : Promise.resolve(null),
  ])

  const badge = contestBadge(contest, t, locale)
  const action = contestAction(contest)
  const href = contestActionHref(locale, contest, action)
  const showJoin = action === "join"
  const showPlay = action === "start" || action === "continue"
  const showResult = action === "viewResult" && !!result

  return (
    <div className="flex flex-col gap-3 pt-1">
      <Link href={`/${locale}/contests`} className="caption flex items-center gap-1 text-link">
        <ChevronLeft size={16} aria-hidden />
        {t.contests.title}
      </Link>
      <FlashNotice code={query.flash ?? query.error} t={t} />

      <Card>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="h3 text-ink">{contest.title}</h2>
            <p className="caption mt-1 text-ink-muted">
              {format(t.contests.starts, { date: formatApiDate(contest.startDate, locale) })} ·{" "}
              {format(t.contests.ends, { date: formatApiDate(contest.endDate, locale) })}
            </p>
          </div>
          <Badge tone={badge.tone}>{badge.text}</Badge>
        </div>
        {contest.description ? <p className="body-sm mt-3 text-ink-muted">{contest.description}</p> : null}

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Stat icon={<Coins size={14} aria-hidden />} label={t.contests.entryFee} value={formatNumber(contest.entryFeeCoins, locale)} />
          <Stat icon={<Trophy size={14} aria-hidden />} label={t.contests.prizePool} value={formatNumber(contest.totalPrizeCoins, locale)} />
          <Stat icon={<Users size={14} aria-hidden />} label={t.contests.participants} value={formatNumber(contest.participantCount, locale)} />
          <Stat
            icon={<Clock size={14} aria-hidden />}
            label={t.contests.questions}
            value={`${contest.questionsCount} · ${format(t.contests.minutes, { count: contest.timeLimitMinutes })}`}
          />
        </div>
      </Card>


      {showJoin ? (
        <Card>
          <p className="body-sm text-ink-muted">
            {contest.entryFeeCoins > 0
              ? format(t.contests.joinFor, { coins: formatNumber(contest.entryFeeCoins, locale) })
              : t.contests.join}
          </p>
          <form action={joinContestAction} className="mt-3">
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="contestId" value={contest.contestId} />
            <Button type="submit" variant="primary" size="lg" fullWidth>
              {contestActionLabel(action, contest, t, locale)}
            </Button>
          </form>
        </Card>
      ) : showPlay ? (
        <Link href={href} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
          {contestActionLabel(action, contest, t, locale)}
          <ArrowRight size={16} aria-hidden />
        </Link>
      ) : showResult ? (
        <a href="#result" className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
          {t.contests.viewResult}
          <ArrowRight size={16} aria-hidden />
        </a>
      ) : (
        <Card>
          <p className="body-sm text-ink-muted">
            {action === "full"
              ? t.contests.full
              : action === "viewResult"
                ? t.contests.ended
                : action === "viewDetails"
                  ? contest.joined
                    ? t.contests.joinHint
                    : t.contests.ended
                  : t.contests.closed}
          </p>
          {action === "full" || action === "closed" ? <Badge tone="neutral">{t.contests.closed}</Badge> : null}
        </Card>
      )}

      {result ? <MyResult result={result} locale={locale} t={t} /> : null}
      {leaderboard ? <Leaderboard data={leaderboard} locale={locale} t={t} /> : null}
    </div>
  )
}

export default async function ContestPage({ params, searchParams }: ContestPageProps) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.contests.title} actions={<Link href={`/${locale}`} className="caption text-link">{t.common.back}</Link>} />
      <Suspense fallback={<DetailSkeleton />}>
        <Content params={params} searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </>
  )
}

