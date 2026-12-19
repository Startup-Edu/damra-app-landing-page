import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { Badge, Button, Card, EmptyState, Skeleton } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { formatApiDate } from "@/lib/display"
import { getSessions, type DeviceSession } from "@/server/mobile"
import { revokeOtherSessionsAction, revokeSessionAction } from "../actions"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.sessions.title }
}

function clientLabel(session: DeviceSession, t: Dictionary): string {
  if (session.deviceName) return session.deviceName
  if (session.client === "pwa") return t.sessions.pwa
  if (session.client === "native") return t.sessions.other
  return t.sessions.web
}

function DevicesSkeleton() {
  return (
    <div className="flex flex-col gap-3 pt-2" aria-busy>
      <Skeleton height={90} />
      <Skeleton height={90} />
    </div>
  )
}

async function Content({ searchParams, locale, t }: { searchParams: Promise<Record<string, string | string[] | undefined>>; locale: Locale; t: Dictionary }) {
  const query = await searchParams
  let sessions: DeviceSession[]
  try {
    sessions = await getSessions(locale)
  } catch (error) {
    unstable_rethrow(error)
    return (
      <div className="pt-2">
        <FlashNotice code={query.error} t={t} amount={query.amount} count={query.count} />
        <Card>
          <p className="body-sm text-ink-muted">{t.errors.generic}</p>
        </Card>
      </div>
    )
  }

  const others = sessions.filter((session) => !session.current)
  return (
    <div className="flex flex-col gap-3 pt-2">
      <FlashNotice code={query.flash ?? query.error} t={t} amount={query.amount} count={query.count} />
      {sessions.length === 0 ? (
        <Card>
          <EmptyState icon="inbox" title={t.sessions.noSessions} description={t.sessions.noSessionsDesc} />
        </Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {sessions.map((session) => (
            <li key={session.id}>
              <Card>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="body font-medium text-ink">{clientLabel(session, t)}</p>
                    <p className="caption mt-1 text-ink-muted">
                      {t.sessions.lastUsed}: {formatApiDate(session.lastUsedAt, locale, true)}
                    </p>
                    <p className="caption text-ink-subtle">
                      {t.sessions.createdAt}: {formatApiDate(session.createdAt, locale, true)}
                    </p>
                  </div>
                  {session.current ? <Badge tone="success">{t.sessions.current}</Badge> : null}
                </div>
                {!session.current ? (
                  <form action={revokeSessionAction} className="mt-3">
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="sessionId" value={session.id} />
                    <Button type="submit" variant="secondary" size="md" fullWidth>
                      {t.sessions.revoke}
                    </Button>
                  </form>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 ? (
        <form action={revokeOtherSessionsAction}>
          <input type="hidden" name="locale" value={locale} />
          <Button type="submit" variant="danger" size="lg" fullWidth>
            {t.sessions.signOutOthers}
          </Button>
        </form>
      ) : null}
    </div>
  )
}

export default async function DevicesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.sessions.title} actions={<Link href={`/${locale}/me`} className="caption text-link">{t.common.back}</Link>} />
      <Suspense fallback={<DevicesSkeleton />}>
        <Content searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </>
  )
}
