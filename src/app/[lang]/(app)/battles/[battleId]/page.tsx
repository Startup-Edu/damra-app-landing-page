import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound, redirect, unstable_rethrow } from "next/navigation"
import { Skeleton } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { LoadError } from "@/components/LoadError"
import { ApiError } from "@/lib/api-core"
import { BattleRoom } from "@/features/battles/BattleRoom"
import type { BattleState } from "@/features/battles/types"
import { LiveQueries } from "@/lib/live"
import { getBattle } from "@/server/mobile"
import { answerBattleAction, createBattleAction, giveUpBattleAction, leaveBattleAction, startBattleAction } from "../actions"

type Params = Promise<{ lang: string; battleId: string }>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.battles.title }
}

async function Content({ params, locale, t }: { params: Params; locale: Locale; t: Dictionary }) {
  const { battleId } = await params
  let battle: BattleState
  try {
    battle = await getBattle(locale, battleId)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound()
    // Someone passed on the address of the room instead of its code.
    if (error instanceof ApiError && error.status === 403) redirect(`/${locale}/battles/join`)
    return <LoadError t={t} href={`/${locale}/battles/${battleId}`} />
  }
  return (
    <LiveQueries key={battleId}>
      <BattleRoom
        locale={locale}
        initial={battle}
        labels={t.battles}
        playLabels={t.play}
        startAction={startBattleAction}
        giveUpAction={giveUpBattleAction}
        answerAction={answerBattleAction}
        leaveAction={leaveBattleAction}
        againAction={createBattleAction}
      />
    </LiveQueries>
  )
}

export default async function BattlePage({ params }: { params: Params }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.battles.title} back={{ href: `/${locale}/compete`, label: t.nav.compete }} />
      <div className="pt-2 pb-6">
        <Suspense fallback={<Skeleton height={280} />}>
          <Content params={params} locale={locale} t={t} />
        </Suspense>
      </div>
    </>
  )
}
