import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { Alert, Card, EmptyState, Skeleton } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { LinkTabs } from "@/components/LinkTabs"
import { ContestListCard } from "@/features/contests/ContestListCard"
import { getContests } from "@/server/mobile"

type ContestTab = "live" | "upcoming" | "ended"
const TABS: ContestTab[] = ["live", "upcoming", "ended"]

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.contests.title }
}

function tabFrom(value: string | string[] | undefined): ContestTab {
  const first = Array.isArray(value) ? value[0] : value
  return first === "upcoming" || first === "ended" ? first : "live"
}

function tabLabel(tab: ContestTab, t: Dictionary): string {
  return tab === "live" ? t.contests.live : tab === "upcoming" ? t.contests.upcoming : t.contests.ended
}

function ContestsSkeleton() {
  return (
    <div className="flex flex-col gap-3 pt-2" aria-busy>
      <Skeleton height={44} />
      <Skeleton height={150} />
      <Skeleton height={150} />
    </div>
  )
}

async function ContestList({
  locale,
  tab,
  t,
}: {
  locale: Locale
  tab: ContestTab
  t: Dictionary
}) {
  let data: Awaited<ReturnType<typeof getContests>>
  try {
    data = await getContests(locale, tab)
  } catch (error) {
    unstable_rethrow(error)
    return (
      <>
        <Alert
          tone="danger"
          title={t.errors.generic}
          action={
            <Link href={`/${locale}/contests?status=${tab}`} className="ds-btn ds-btn--secondary ds-btn--sm">
              {t.common.retry}
            </Link>
          }
        />
        <Skeleton height={150} />
      </>
    )
  }

  if (data.items.length === 0) {
    return (
      <Card>
        <EmptyState icon="inbox" title={t.contests.noContests} description={t.contests.noContestsDesc} />
      </Card>
    )
  }

  return (
    <>
      {data.items.map((contest) => (
        <ContestListCard key={contest.contestId} contest={contest} locale={locale} t={t} />
      ))}
    </>
  )
}

async function Content({
  searchParams,
  locale,
  t,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
  locale: Locale
  t: Dictionary
}) {
  const query = await searchParams
  const tab = tabFrom(query.status)

  return (
    <div className="flex flex-col gap-3 pt-1">
      <LinkTabs
        label={t.contests.title}
        active={tab}
        items={TABS.map((item) => ({ key: item, label: tabLabel(item, t), href: `/${locale}/contests?status=${item}` }))}
      />

      <ContestList locale={locale} tab={tab} t={t} />
    </div>
  )
}

export default async function ContestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.contests.title} back={{ href: `/${locale}/compete`, label: t.nav.compete }} />
      <Suspense fallback={<ContestsSkeleton />}>
        <Content searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </>
  )
}
