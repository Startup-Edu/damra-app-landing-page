"use client"

import { useActionState, useState } from "react"
import { Alert, Button, Dialog, TextField } from "@/ds"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import type { FormState } from "../../../(auth)/actions"
import { changePasswordAction, deleteAccountAction } from "../actions"

type Props = { locale: Locale; t: Dictionary }

function Notice({ state }: { state: FormState }) {
  if (state.error) return <Alert tone="danger">{state.error}</Alert>
  return state.notice ? <Alert tone="success">{state.notice}</Alert> : null
}

export function PasswordForm({ locale, t }: Props) {
  const [state, action, pending] = useActionState(changePasswordAction, {})
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <Notice state={state} />
      <TextField name="current" type="password" label={t.me.currentPassword} autoComplete="current-password" required size="lg" />
      <TextField name="password" type="password" label={t.auth.newPassword} hint={t.auth.passwordHint} autoComplete="new-password" required size="lg" />
      <TextField name="confirmedPassword" type="password" label={t.auth.confirmPassword} autoComplete="new-password" required size="lg" />
      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending} loadingLabel={t.common.working}>
        {t.me.password}
      </Button>
    </form>
  )
}

export function DeleteAccount({ locale, t }: Props) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(deleteAccountAction, {})
  return (
    <>
      <Button variant="danger" size="lg" fullWidth onClick={() => setOpen(true)}>
        {t.me.deleteAction}
      </Button>
      <Dialog
        open={open}
        title={t.me.deleteTitle}
        description={t.me.deleteConfirm}
        onClose={() => setOpen(false)}
        closeLabel={t.me.cancel}
        tone="danger"
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t.me.cancel}
            </Button>
            <Button type="submit" form="delete-account" variant="danger" loading={pending} loadingLabel={t.common.working}>
              {t.me.deleteAction}
            </Button>
          </>
        }
      >
        <form id="delete-account" action={action} className="flex flex-col gap-4" noValidate>
          <input type="hidden" name="locale" value={locale} />
          <Notice state={state} />
          <TextField name="password" type="password" label={t.auth.password} autoComplete="current-password" required size="lg" autoFocus />
        </form>
      </Dialog>
    </>
  )
}
