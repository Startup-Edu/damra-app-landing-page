import { Suspense, cache } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { Badge, Button, Card, Skeleton, TextField, buttonClass } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { ContestListCard } from "@/features/contests/ContestListCard"
import { ExamCard } from "@/features/exams/ExamCard"
import { optional } from "@/lib/action-utils"
import { localizedText } from "@/lib/display"
import { getBattles, getContests, getMyExams } from "@/server/mobile"
import { joinBattleAction } from "../battles/actions"

type Query = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.nav.compete }
}

async function Notice({ searchParams, t }: { searchParams: Query; t: Dictionary }) {
  const query = await searchParams
  return <FlashNotice code={query.flash ?? query.error} t={t} />
}

/** Shared by the sections below: ready together, they appear together. React holds back parts that arrive one by one. */
const load = cache(async (locale: Locale) => {
  const [battles, exams, live, upcoming] = await Promise.all([
    optional(getBattles(locale)),
    optional(getMyExams(locale)),
    optional(getContests(locale, "live", 1, 2)),
    optional(getContests(locale, "upcoming", 1, 2)),
  ])
  return { battles, exams, contests: [...(live?.items ?? []), ...(upcoming?.items ?? [])].slice(0, 2) }
})

async function OpenBattles({ locale, t }: { locale: Locale; t: Dictionary }) {
  const { battles } = await load(locale)
  if (!battles?.length) return null
  return (
    <Card title={t.battles.yours}>
      <ul className="flex flex-col gap-3">
        {battles.map((battle) => (
          <li key={battle.battleId} className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="body truncate font-medium text-ink">
                {battle.subject ? localizedText(locale, battle.subject.nameEn, battle.subject.nameKh) : t.battles.mixed}
              </p>
              <p className="caption text-ink-muted">
                {battle.roomCode} · {t.battles.players} {battle.participantsCount}/{battle.maxParticipants}
              </p>
              <Badge tone={battle.status === "WAITING" ? "info" : "danger"}>{battle.status === "WAITING" ? t.battles.waiting : t.battles.running}</Badge>
            </div>
            <Link href={`/${locale}/battles/${battle.battleId}`} className={buttonClass({ variant: battle.status === "WAITING" ? "secondary" : "primary", size: "lg" })}>
              {t.battles.open}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

async function MyExams({ locale, t }: { locale: Locale; t: Dictionary }) {
  const { exams } = await load(locale)
  return exams?.map((exam) => <ExamCard key={exam.examId} exam={exam} locale={locale} t={t} />)
}

async function Contests({ locale, t }: { locale: Locale; t: Dictionary }) {
  const { contests } = await load(locale)
  if (!contests.length) return <p className="body-sm text-ink-muted">{t.contests.noContestsDesc}</p>
  return contests.map((contest) => <ContestListCard key={contest.contestId} contest={contest} locale={locale} t={t} />)
}

/** Kept for 30 s on the device, so coming back is instant. Actions that change it call revalidatePath. */
export const unstable_dynamicStaleTime = 30

export default async function CompetePage({ searchParams }: { searchParams: Query }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.nav.compete} />
      <div className="flex flex-col gap-4 pt-2 pb-6">
        <Suspense fallback={null}>
          <Notice searchParams={searchParams} t={t} />
        </Suspense>
        <Suspense fallback={null}>
          <OpenBattles locale={locale} t={t} />
        </Suspense>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
          <section className="flex flex-col gap-3">
            <h2 className="h4 text-ink">{t.battles.title}</h2>
            <Card>
              <p className="body-sm text-ink-muted">{t.battles.intro}</p>
              <Link
                href={`/${locale}/battles/new`}
                className={buttonClass({ variant: "primary", size: "lg", fullWidth: true }) + " mt-4"}
              >
                {t.battles.create}
              </Link>
              <form action={joinBattleAction} className="mt-4 flex flex-col gap-2">
                <input type="hidden" name="locale" value={locale} />
                <TextField
                  name="code"
                  label={t.battles.code}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={12}
                  required
                  size="lg"
                  className="[&_input]:uppercase [&_input]:tracking-[0.2em]"
                />
                <Button type="submit" variant="secondary" size="lg" fullWidth>
                  {t.battles.join}
                </Button>
              </form>
            </Card>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="h4 text-ink">{t.exams.title}</h2>
            <Suspense fallback={<Skeleton height={120} />}>
              <MyExams locale={locale} t={t} />
            </Suspense>
            <Card>
              <p className="body-sm text-ink-muted">{t.exams.intro}</p>
              <div className="mt-4 flex flex-col gap-2">
                <Link href={`/${locale}/exams/join`} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
                  {t.exams.enterCode}
                </Link>
                <Link href={`/${locale}/exams`} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
                  {t.exams.schoolList}
                </Link>
              </div>
            </Card>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="h4 text-ink">{t.contests.title}</h2>
            <Suspense fallback={<Skeleton height={180} />}>
              <Contests locale={locale} t={t} />
            </Suspense>
            <Link href={`/${locale}/contests`} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
              {t.contests.seeAll}
            </Link>
          </section>
        </div>
      </div>
    </>
  )
}
