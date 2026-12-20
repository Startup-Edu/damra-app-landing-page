import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { ChevronRight } from "lucide-react"
import { Badge, Card, EmptyState, Skeleton, buttonClass } from "@/ds"
import { getDictionary } from "@/i18n/dictionaries"
import { format, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { LinkTabs } from "@/components/LinkTabs"
import { LoadError } from "@/components/LoadError"
import { optional } from "@/lib/action-utils"
import { formatApiDate, formatNumber, localizedText } from "@/lib/display"
import { HISTORY_TYPES, getHistory, type HistoryItem, type HistoryType } from "@/server/mobile"

type Query = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.history.title }
}

const PAGE_OF: Record<HistoryType, string> = { quiz: "/me/history/quiz", battle: "/battles", exam: "/exams", contest: "/contests" }
const OUTCOME = { WON: ["won", "success"], LOST: ["lost", "neutral"], DRAW: ["draw", "info"] } as const

/** The right-hand side: what came out of it. */
function Outcome({ item, t, locale }: { item: HistoryItem; t: Dictionary; locale: Locale }) {
  if (item.outcome) {
    const [key, tone] = OUTCOME[item.outcome]
    return <Badge tone={tone}>{t.history[key]}</Badge>
  }
  return item.rank ? <Badge tone="brand">{format(t.history.rank, { rank: formatNumber(item.rank, locale) })}</Badge> : null
}

async function Content({ searchParams, locale, t }: { searchParams: Query; locale: Locale; t: Dictionary }) {
  const query = await searchParams
  const type = HISTORY_TYPES.find((known) => known === query.type) ?? "quiz"
  const page = Math.max(1, Math.trunc(Number(query.page)) || 1)
  const href = (to: HistoryType, n = 1) => `/${locale}/me/history?type=${to}${n > 1 ? `&page=${n}` : ""}`

  const data = await optional(getHistory(locale, type, page))
  return (
    <>
      <LinkTabs label={t.history.title} active={type} items={HISTORY_TYPES.map((key) => ({ key, label: t.history[key], href: href(key) }))} />
      {!data ? (
        <LoadError t={t} href={href(type, page)} />
      ) : data.items.length === 0 ? (
        <Card>
          <EmptyState icon="inbox" title={t.history.empty} description={t.history.emptyDesc} />
        </Card>
      ) : (
        <>
          <Card>
            <ul className="-my-2 divide-y divide-line">
              {data.items.map((item) => (
                <li key={item.id}>
                  <Link href={`/${locale}${PAGE_OF[type]}/${item.id}`} className="flex min-h-16 items-center gap-3 py-2 hover:text-primary-text">
                    <span className="min-w-0 flex-1">
                      <span className="body block truncate font-medium">
                        {item.title || (item.subject ? localizedText(locale, item.subject.nameEn, item.subject.nameKh) : t.battles.mixed)}
                      </span>
                      <span className="caption block text-ink-muted">
                        {formatApiDate(item.finishedAt, locale, true)} ·{" "}
                        {type === "exam" && !item.final
                          ? t.history.waitingResults
                          : format(t.play.correctCount, { correct: formatNumber(item.correctCount ?? 0, locale), total: formatNumber(item.totalQuestions ?? 0, locale) })}
                      </span>
                    </span>
                    <Outcome item={item} t={t} locale={locale} />
                    <ChevronRight size={20} className="shrink-0 text-ink-subtle" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          {page > 1 || data.hasMore ? (
            <div className="flex justify-between gap-2">
              {page > 1 ? (
                <Link href={href(type, page - 1)} className={buttonClass({ variant: "secondary", size: "lg" })}>
                  {t.history.newer}
                </Link>
              ) : (
                <span />
              )}
              {data.hasMore ? (
                <Link href={href(type, page + 1)} className={buttonClass({ variant: "secondary", size: "lg" })}>
                  {t.history.older}
                </Link>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </>
  )
}

/** Kept for 30 s on the device, so coming back is instant. Actions that change it call revalidatePath. */
export const unstable_dynamicStaleTime = 30

export default async function HistoryPage({ searchParams }: { searchParams: Query }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.history.title} back={{ href: `/${locale}/me`, label: t.nav.me }} />
      <div className="flex max-w-3xl flex-col gap-4 pt-2 pb-6">
        <Suspense fallback={<Skeleton height={320} />}>
          <Content searchParams={searchParams} locale={locale} t={t} />
        </Suspense>
      </div>
    </>
  )
}
