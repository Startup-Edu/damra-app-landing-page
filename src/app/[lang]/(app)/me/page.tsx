import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { ChevronRight } from "lucide-react"
import { Alert, Avatar, Button, Card, Skeleton } from "@/ds"
import { getDictionary } from "@/i18n/dictionaries"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { LanguageSwitch } from "@/components/LanguageSwitch"
import { ThemeSwitch } from "@/components/ThemeSwitch"
import { optional } from "@/lib/action-utils"
import { formatNumber } from "@/lib/display"
import { getPlayer } from "@/server/player"
import { getStats } from "@/server/mobile"
import { signOutAction } from "../../(auth)/actions"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.nav.me }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-surface-sunken p-3">
      <p className="caption text-ink-muted">{label}</p>
      <p className="body font-medium tabular-nums text-ink">{value}</p>
    </div>
  )
}

async function ProfileCard({ locale, t }: { locale: Locale; t: Dictionary }) {
  const [player, stats] = await Promise.all([optional(getPlayer(locale)), optional(getStats(locale))])

  if (!player) {
    return (
      <Card>
        <Alert tone="danger" title={t.errors.generic} />
      </Card>
    )
  }

  return (
    <Card>
      <div className="flex items-center gap-3">
        <Avatar name={player.name} src={player.avatar?.url} size={56} />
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
        <Stat label={t.me.globalRank} value={stats?.globalRank ? `#${formatNumber(stats.globalRank, locale)}` : "—"} />
        <Stat label={t.me.totalScore} value={stats ? formatNumber(stats.totalScore, locale) : "—"} />
        <Stat label={t.me.battlesWon} value={stats ? formatNumber(stats.battlesWon, locale) : "—"} />
      </div>
    </Card>
  )
}

function Row({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 items-center justify-between gap-3 py-2 hover:text-primary-text">
        <span className="min-w-0">
          <span className="body block font-medium">{title}</span>
          <span className="caption block text-ink-muted">{text}</span>
        </span>
        <ChevronRight size={20} className="shrink-0 text-ink-subtle" aria-hidden />
      </Link>
    </li>
  )
}

/** Kept for 30 s on the device, so coming back is instant. Actions that change it call revalidatePath. */
export const unstable_dynamicStaleTime = 30

export default async function MePage() {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.nav.me} />
      <div className="grid grid-cols-1 gap-4 pt-2 pb-6 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-4">
          <Suspense fallback={<Skeleton height={340} />}>
            <ProfileCard locale={locale} t={t} />
          </Suspense>
        </div>
        <div className="flex flex-col gap-4">
          <Card>
            <ul className="-my-2 divide-y divide-line">
              <Row href={`/${locale}/me/edit`} title={t.me.edit} text={t.me.editDesc} />
              <Row href={`/${locale}/me/history`} title={t.history.title} text={t.me.historyDesc} />
              <Row href={`/${locale}/me/student-id`} title={t.student.title} text={t.me.studentIdDesc} />
              <Row href={`/${locale}/me/devices`} title={t.me.devices} text={t.me.devicesDesc} />
            </ul>
          </Card>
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
      </div>
    </>
  )
}
