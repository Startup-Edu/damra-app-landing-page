import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { Alert, Badge, Button, Card, Skeleton } from "@/ds"
import { getDictionary } from "@/i18n/dictionaries"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { InitialsAvatar } from "@/components/InitialsAvatar"
import { LanguageSwitch } from "@/components/LanguageSwitch"
import { ThemeSwitch } from "@/components/ThemeSwitch"
import { formatNumber } from "@/lib/display"
import { getPlayer } from "@/server/player"
import { getStats } from "@/server/mobile"
import { signOutAction } from "../../(auth)/actions"
import { removeAvatarAction, uploadAvatarAction } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.nav.me }
}

async function optional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise
  } catch (error) {
    unstable_rethrow(error)
    return null
  }
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy>
      <div className="flex items-center gap-3">
        <Skeleton circle width={56} height={56} />
        <Skeleton width="55%" height={24} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Skeleton height={64} />
        <Skeleton height={64} />
        <Skeleton height={64} />
        <Skeleton height={64} />
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-surface-sunken p-3">
      <p className="caption text-ink-muted">{label}</p>
      <p className="body font-medium tabular-nums text-ink">{value}</p>
    </div>
  )
}

async function ProfileCard({ locale, t, query }: { locale: Locale; t: Dictionary; query: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await query
  const [player, stats] = await Promise.all([optional(getPlayer(locale)), optional(getStats(locale))])

  if (!player) {
    return (
      <Card>
        <Alert tone="danger" title={t.errors.generic} />
      </Card>
    )
  }

  return (
    <>
      <Card>
        <FlashNotice code={params.flash ?? params.error} t={t} amount={params.amount} count={params.count} />
        <div className="flex items-center gap-3">
          <InitialsAvatar name={player.name} size={56} />
          <div className="min-w-0">
            <p className="h4 truncate text-ink">{player.name}</p>
            <p className="body-sm truncate text-ink-muted">{player.email}</p>
          </div>
        </div>

        <h3 className="h4 mt-4 text-ink">{t.me.stats}</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat label={t.me.quizzes} value={stats ? formatNumber(stats.quizzesPlayed, locale) : "—"} />
          <Stat label={t.me.accuracy} value={stats ? `${formatNumber(stats.accuracyPercentage, locale)}%` : "—"} />
          <Stat label={t.me.correctAnswers} value={stats ? formatNumber(stats.correctAnswers, locale) : "—"} />
          <Stat label={t.me.globalRank} value={stats ? `#${formatNumber(stats.globalRank, locale)}` : "—"} />
          <Stat label={t.me.totalScore} value={stats ? formatNumber(stats.totalScore, locale) : "—"} />
          <Stat label={t.me.earnings} value={stats ? formatNumber(stats.totalEarnings, locale) : "—"} />
        </div>

        <Link
          href={`/${locale}/me/devices`}
          className="mt-3 flex min-h-12 items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 transition-colors hover:bg-surface-hover"
        >
          <span className="body-sm font-medium text-ink">{t.me.devices}</span>
          <ChevronRight size={18} className="text-ink-subtle" aria-hidden />
        </Link>
      </Card>

      <Card title={t.me.avatar} description={t.me.photoHint}>
        <div className="flex items-center gap-3">
          <InitialsAvatar name={player.name} size={48} />
          {player.avatar ? <Badge tone="success">{t.me.photoSaved}</Badge> : null}
        </div>
        <form action={uploadAvatarAction} className="mt-3 flex flex-col gap-2">
          <input type="hidden" name="locale" value={locale} />
          <input
            type="file"
            name="file"
            accept="image/jpeg,image/png,image/webp"
            required
            className="block w-full text-sm text-ink-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface-sunken file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink"
          />
          <Button type="submit" variant="secondary" size="md" fullWidth>
            {t.me.changePhoto}
          </Button>
        </form>
        {player.avatar ? (
          <form action={removeAvatarAction} className="mt-2">
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" variant="ghost" size="md" fullWidth>
              {t.me.removePhoto}
            </Button>
          </form>
        ) : null}
      </Card>
    </>
  )
}

export default async function MePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.nav.me} />
      <div className="flex flex-col gap-4 pb-6">
        <Suspense fallback={<ProfileSkeleton />}>
          <ProfileCard locale={locale} t={t} query={searchParams} />
        </Suspense>
        <Card title={t.me.language}>
          <Suspense fallback={null}>
            <LanguageSwitch current={locale} />
          </Suspense>
        </Card>
        <Card title={t.me.theme}>
          <ThemeSwitch labels={t.me} />
        </Card>
        <form action={signOutAction}>
          <input type="hidden" name="locale" value={locale} />
          <Button type="submit" variant="secondary" size="lg" fullWidth>
            {t.auth.signOut}
          </Button>
        </form>
      </div>
    </>
  )
}
