import { Suspense } from "react"
import type { Metadata } from "next"
import { Button, Card, TextField } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { FormSkeleton } from "@/components/FormSkeleton"
import { joinBattleAction } from "../actions"

type Query = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.battles.joinTitle }
}

/** A shared link brings the code along; joining still takes a tap, because opening a link must not start a battle. */
async function JoinForm({ searchParams, locale, t }: { searchParams: Query; locale: Locale; t: Dictionary }) {
  const { code, error } = await searchParams
  return (
    <form action={joinBattleAction} className="flex flex-col gap-4">
      <FlashNotice code={error} t={t} />
      <input type="hidden" name="locale" value={locale} />
      <TextField
        name="code"
        label={t.battles.code}
        defaultValue={typeof code === "string" ? code : ""}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={12}
        required
        size="lg"
        className="[&_input]:uppercase [&_input]:tracking-[0.2em]"
      />
      <Button type="submit" variant="primary" size="lg" fullWidth>
        {t.battles.join}
      </Button>
    </form>
  )
}

export default async function JoinBattlePage({ searchParams }: { searchParams: Query }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.battles.joinTitle} back={{ href: `/${locale}/compete`, label: t.nav.compete }} />
      <div className="max-w-xl pt-2 pb-6">
        <Card>
          <p className="body-sm mb-4 text-ink-muted">{t.battles.joinDesc}</p>
          <Suspense fallback={<FormSkeleton fields={1} />}>
            <JoinForm searchParams={searchParams} locale={locale} t={t} />
          </Suspense>
        </Card>
      </div>
    </>
  )
}
