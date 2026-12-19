import { Suspense } from "react"
import type { Metadata } from "next"
import { Avatar, Button, Card, Skeleton, TextField } from "@/ds"
import { getDictionary } from "@/i18n/dictionaries"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { AppBar } from "@/components/AppBar"
import { FlashNotice } from "@/components/FlashNotice"
import { LoadError } from "@/components/LoadError"
import { PhotoInput } from "@/components/PhotoInput"
import { optional } from "@/lib/action-utils"
import { getPlayer } from "@/server/player"
import { removeAvatarAction, renameAction, uploadAvatarAction } from "../actions"
import { DeleteAccount, PasswordForm } from "./forms"

type Query = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary()
  return { title: t.me.edit }
}

async function Profile({ searchParams, locale, t }: { searchParams: Query; locale: Locale; t: Dictionary }) {
  const query = await searchParams
  const player = await optional(getPlayer(locale))
  if (!player) return <LoadError t={t} href={`/${locale}/me/edit`} />
  return (
    <div className="flex flex-col gap-4">
      <FlashNotice code={query.flash ?? query.error} t={t} />
      <Card title={t.auth.name}>
        <form action={renameAction} className="flex flex-col gap-3">
          <input type="hidden" name="locale" value={locale} />
          <TextField name="name" aria-label={t.auth.name} defaultValue={player.name} autoComplete="name" minLength={2} maxLength={60} required size="lg" />
          <Button type="submit" variant="primary" size="lg" fullWidth>
            {t.me.saveName}
          </Button>
        </form>
      </Card>
      <Card title={t.me.avatar}>
        <form action={uploadAvatarAction} className="flex flex-col gap-3">
          <input type="hidden" name="locale" value={locale} />
          <Avatar name={player.name} src={player.avatar?.url} size={96} />
          <PhotoInput label={t.me.choosePhoto} hint={t.me.photoHint} />
          <Button type="submit" variant="primary" size="lg" fullWidth>
            {t.me.changePhoto}
          </Button>
        </form>
        {player.avatar ? (
          <form action={removeAvatarAction} className="mt-2">
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" variant="ghost" size="lg" fullWidth>
              {t.me.removePhoto}
            </Button>
          </form>
        ) : null}
      </Card>
    </div>
  )
}

export default async function EditProfilePage({ searchParams }: { searchParams: Query }) {
  const { locale, t } = await getDictionary()
  return (
    <>
      <AppBar title={t.me.edit} back={{ href: `/${locale}/me`, label: t.nav.me }} />
      <div className="grid grid-cols-1 gap-4 pt-2 pb-6 lg:grid-cols-2 lg:items-start">
        <Suspense fallback={<Skeleton height={420} />}>
          <Profile searchParams={searchParams} locale={locale} t={t} />
        </Suspense>
        <div className="flex flex-col gap-4">
          <Card title={t.me.password} description={t.me.passwordDesc}>
            <PasswordForm locale={locale} t={t} />
          </Card>
          <Card title={t.me.deleteTitle} description={t.me.deleteDesc}>
            <DeleteAccount locale={locale} t={t} />
          </Card>
        </div>
      </div>
    </>
  )
}
