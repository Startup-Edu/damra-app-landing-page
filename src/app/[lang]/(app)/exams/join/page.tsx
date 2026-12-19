import { Suspense } from "react"
import type { Metadata } from "next"
import { Button, Card, TextField } from "@/ds"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { FormSkeleton } from "@/components/FormSkeleton"
import { optional } from "@/lib/action-utils"
import { getPlayer } from "@/server/player"
import { joinExamAction } from "../actions"

type Query = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.exams.enterCode }
}

/** The teacher's code and the student's real name are all it takes. */
async function JoinForm({ searchParams, locale, t }: { searchParams: Query; locale: Locale; t: Dictionary }) {
  const { code, error } = await searchParams
  const player = await optional(getPlayer(locale))
  return (
    <form action={joinExamAction} className="flex flex-col gap-4">
      <FlashNotice code={error} t={t} />
      <input type="hidden" name="locale" value={locale} />
      <TextField
        name="code"
        label={t.exams.code}
        defaultValue={typeof code === "string" ? code : ""}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={20}
        required
        size="lg"
        className="[&_input]:uppercase [&_input]:tracking-[0.2em]"
      />
      <TextField
        name="fullName"
        label={t.exams.fullName}
        hint={t.exams.fullNameHint}
        defaultValue={player?.name}
        autoComplete="name"
        minLength={2}
        maxLength={100}
        required
        size="lg"
      />
      <Button type="submit" variant="primary" size="lg" fullWidth>
        {t.exams.join}
      </Button>
    </form>
  )
}

export default async function JoinExamPage({ searchParams }: { searchParams: Query }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.exams.enterCode} back={{ href: `/${locale}/compete`, label: t.nav.compete }} />
      <div className="max-w-xl pt-2 pb-6">
        <Card>
          <p className="body-sm mb-4 text-ink-muted">{t.exams.intro}</p>
          <Suspense fallback={<FormSkeleton fields={2} />}>
            <JoinForm searchParams={searchParams} locale={locale} t={t} />
          </Suspense>
        </Card>
      </div>
    </>
  )
}
