import { Suspense } from "react"
import type { Metadata } from "next"
import { unstable_rethrow } from "next/navigation"
import { Button, Card, Select } from "@/ds"
import { format, type Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { FormSkeleton } from "@/components/FormSkeleton"
import { LoadError } from "@/components/LoadError"
import { getCategories, type CategorySummary } from "@/server/mobile"
import { createBattleAction } from "../actions"

type Query = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.battles.create }
}

async function CreateForm({ searchParams, locale, t }: { searchParams: Query; locale: Locale; t: Dictionary }) {
  const { error: code } = await searchParams
  let subjects: CategorySummary[]
  try {
    subjects = await getCategories(locale)
  } catch (error) {
    unstable_rethrow(error)
    return <LoadError t={t} href={`/${locale}/battles/new`} />
  }
  return (
    <form action={createBattleAction} className="flex flex-col gap-4">
      <FlashNotice code={code} t={t} />
      <input type="hidden" name="locale" value={locale} />
      <Select name="categoryId" label={t.battles.subject} placeholder={t.play.choose} required size="lg" options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
      <Select
        name="players"
        label={t.battles.howManyPlayers}
        size="lg"
        defaultValue="2"
        options={[2, 3, 4, 5, 6, 8, 10].map((count) => ({ value: String(count), label: count === 2 ? t.battles.twoPlayers : format(t.battles.playersCount, { count }) }))}
      />
      <Select
        name="questions"
        label={t.battles.howManyQuestions}
        size="lg"
        defaultValue="5"
        options={[5, 10, 15, 20].map((count) => ({ value: String(count), label: format(t.battles.questionsCount, { count }) }))}
      />
      <Button type="submit" variant="primary" size="lg" fullWidth>
        {t.battles.openRoom}
      </Button>
    </form>
  )
}

export default async function NewBattlePage({ searchParams }: { searchParams: Query }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.battles.create} back={{ href: `/${locale}/compete`, label: t.nav.compete }} />
      <div className="max-w-xl pt-2 pb-6">
        <Card>
          <p className="body-sm mb-4 text-ink-muted">{t.battles.createDesc}</p>
          <Suspense fallback={<FormSkeleton fields={3} />}>
            <CreateForm searchParams={searchParams} locale={locale} t={t} />
          </Suspense>
        </Card>
      </div>
    </>
  )
}
