import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { Coins, Gift, TrendingUp } from "lucide-react"
import { Alert, Badge, Button, Card, EmptyState, Skeleton, buttonClass } from "@/ds"
import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { formatApiDate, formatNumber } from "@/lib/display"
import { getCoinPackages, getWallet, type CoinPackage, type WalletData } from "@/server/mobile"
import { claimRewardAction } from "./actions"

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.wallet.title }
}

function WalletSkeleton() {
  return (
    <div className="flex flex-col gap-3 pt-2" aria-busy>
      <Skeleton height={120} />
      <Skeleton height={180} />
      <Skeleton height={160} />
      <Skeleton height={120} />
    </div>
  )
}

function transactionLabel(type: string, t: Dictionary): string {
  return (t.wallet.types as Record<string, string>)[type.toLowerCase()] ?? type
}

function BalanceCard({ wallet, locale, t }: { wallet: WalletData; locale: Locale; t: Dictionary }) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-warning-soft text-warning">
          <Coins size={24} aria-hidden />
        </span>
        <div>
          <p className="caption text-ink-muted">{t.wallet.balance}</p>
          <p className="h2 tabular-nums text-ink">{formatNumber(wallet.coins, locale)}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-md bg-surface-sunken p-2">
        <TrendingUp size={16} className="text-success" aria-hidden />
        <span className="caption text-ink-muted">{t.wallet.totalEarned}</span>
        <span className="body-sm ml-auto font-medium tabular-nums text-ink">{formatNumber(wallet.totalEarnings, locale)}</span>
      </div>
    </Card>
  )
}

function RewardCard({ wallet, locale, t }: { wallet: WalletData; locale: Locale; t: Dictionary }) {
  const status = wallet.dailyRewardStatus
  const schedule = Object.entries(status.rewardSchedule)
    .map(([day, coins]) => ({ day: Number(day), coins: Number(coins) }))
    .sort((a, b) => a.day - b.day)
  return (
    <Card title={t.wallet.dailyReward} description={format(t.wallet.streak, { days: status.currentStreak })}>
      <div className="flex flex-col gap-3">
        <ul className="grid grid-cols-4 gap-1.5">
          {schedule.map((item) => {
            const claimed = status.claimedToday && item.day === status.currentStreak
            return (
              <li
                key={item.day}
                className={
                  claimed
                    ? "rounded-md border border-success bg-success-soft p-2 text-center"
                    : "rounded-md border border-line bg-surface p-2 text-center"
                }
              >
                <p className="caption text-ink-muted">{format(t.wallet.rewardDay, { day: item.day })}</p>
                <p className="body-sm font-medium tabular-nums text-ink">{formatNumber(item.coins, locale)}</p>
              </li>
            )
          })}
        </ul>
        {status.claimedToday ? (
          <Badge tone="success">{t.wallet.claimed}</Badge>
        ) : (
          <>
            <p className="caption text-ink-muted">{format(t.wallet.nextReward, { coins: formatNumber(status.nextRewardCoins, locale) })}</p>
            <form action={claimRewardAction}>
              <input type="hidden" name="locale" value={locale} />
              <Button type="submit" variant="primary" size="lg" fullWidth iconStart={<Gift size={18} aria-hidden />}>
                {t.wallet.claim}
              </Button>
            </form>
          </>
        )}
      </div>
    </Card>
  )
}

async function Content({ searchParams, locale, t }: { searchParams: Promise<Record<string, string | string[] | undefined>>; locale: Locale; t: Dictionary }) {
  const query = await searchParams
  let wallet: WalletData
  let packages: CoinPackage[]
  try {
    ;[wallet, packages] = await Promise.all([getWallet(locale), getCoinPackages(locale)])
  } catch (error) {
    unstable_rethrow(error)
    return (
      <div className="flex flex-col gap-3 pt-2">
        <FlashNotice code={query.error} t={t} amount={query.amount} count={query.count} />
        <Alert
          tone="danger"
          title={t.errors.generic}
          action={
            <Link href={`/${locale}/wallet`} className={buttonClass({ variant: "secondary", size: "sm" })}>
              {t.common.retry}
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 pt-2">
      <FlashNotice code={query.flash ?? query.error} t={t} amount={query.amount} count={query.count} />
      <BalanceCard wallet={wallet} locale={locale} t={t} />
      <RewardCard wallet={wallet} locale={locale} t={t} />

      <Card title={t.wallet.transactions}>
        {wallet.transactions.length === 0 ? (
          <EmptyState icon="inbox" title={t.wallet.noTransactions} description={t.wallet.noTransactionsDesc} />
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {wallet.transactions.map((tx) => (
              <li key={tx.id} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="body-sm font-medium text-ink">{transactionLabel(tx.type, t)}</p>
                  <p className="caption truncate text-ink-muted">{tx.description}</p>
                  <p className="caption text-ink-subtle">{formatApiDate(tx.createdAt, locale, true)}</p>
                </div>
                <span className={tx.amount >= 0 ? "body-sm font-medium tabular-nums text-success" : "body-sm font-medium tabular-nums text-danger"}>
                  {tx.amount >= 0 ? "+" : "-"}
                  {formatNumber(Math.abs(tx.amount), locale)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={t.wallet.store} description={t.wallet.storeUnavailable}>
        <ul className="flex flex-col divide-y divide-line">
          {packages.map((pkg) => (
            <li key={pkg.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="body-sm font-medium text-ink">{pkg.title}</p>
                <p className="caption text-ink-muted">
                  {formatNumber(pkg.coins, locale)} {t.wallet.coins}
                </p>
              </div>
              <span className="body-sm font-medium tabular-nums text-ink">${pkg.priceUsd.toFixed(2)}</span>
            </li>
          ))}
        </ul>
        <p className="caption mt-3 text-ink-subtle">{t.wallet.storeNote}</p>
      </Card>
    </div>
  )
}

/** Kept for 30 s on the device, so coming back is instant. Actions that change it call revalidatePath. */
export const unstable_dynamicStaleTime = 30

export default async function WalletPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.wallet.title} back={{ href: `/${locale}`, label: t.nav.home }} />
      <Suspense fallback={<WalletSkeleton />}>
        <Content searchParams={searchParams} locale={locale} t={t} />
      </Suspense>
    </>
  )
}
