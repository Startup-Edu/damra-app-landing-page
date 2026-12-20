"use client"

import Link from "next/link"
import { useActionState } from "react"
import { useSearchParams } from "next/navigation"
import { Alert, Button, TextField, buttonClass } from "@/ds"
import type { Locale } from "@/i18n/config"
import { format } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { forgotPasswordAction, resendCodeAction, resetPasswordAction, signInAction, signUpAction, verifyAction, type FormState } from "./actions"

type Props = { locale: Locale; t: Dictionary }

/** `?next=…` to carry on to the next sign-in page, or nothing. */
function useNextQuery() {
  const next = useSearchParams().get("next")
  return next ? `?${new URLSearchParams({ next })}` : ""
}

/** Hidden field: where to go once signed in. */
function NextField() {
  return <input type="hidden" name="next" value={useSearchParams().get("next") ?? ""} />
}

export function WelcomeLinks({ locale, labels }: { locale: Locale; labels: { getStarted: string; haveAccount: string } }) {
  const query = useNextQuery()
  return (
    <>
      <Link href={`/${locale}/sign-up${query}`} className={buttonClass({ variant: "primary", size: "lg", fullWidth: true })}>
        <span className="ds-btn__label">{labels.getStarted}</span>
      </Link>
      <Link href={`/${locale}/sign-in${query}`} className={buttonClass({ variant: "secondary", size: "lg", fullWidth: true })}>
        <span className="ds-btn__label">{labels.haveAccount}</span>
      </Link>
    </>
  )
}

function Notice({ state }: { state: FormState }) {
  if (state.error) return <Alert tone="danger">{state.error}</Alert>
  if (state.notice) return <Alert tone="success">{state.notice}</Alert>
  return null
}

export function SignInForm({ locale, t }: Props) {
  const params = useSearchParams()
  const query = useNextQuery()
  const [state, action, pending] = useActionState(signInAction, {})
  const banner: FormState = params.get("verified")
    ? { notice: t.auth.verified }
    : params.get("reset")
      ? { notice: t.auth.passwordReset }
      : params.get("deleted")
        ? { notice: t.auth.accountDeleted }
        : params.get("reason") === "session"
          ? { error: t.errors.sessionEnded }
          : {}
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <NextField />
      <Notice state={state.error || state.notice ? state : banner} />
      <TextField
        name="email"
        type="email"
        label={t.auth.email}
        autoComplete="email"
        inputMode="email"
        required
        size="lg"
        defaultValue={state.values?.email ?? params.get("email") ?? ""}
      />
      <TextField name="password" type="password" label={t.auth.password} autoComplete="current-password" required size="lg" />
      <Link href={`/${locale}/forgot-password`} className="body-sm flex min-h-11 items-center self-end text-link underline-offset-2 hover:underline">
        {t.auth.forgotPassword}
      </Link>
      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending} loadingLabel={t.common.working}>
        {t.auth.signIn}
      </Button>
      <p className="body-sm text-center text-ink-muted">
        {t.auth.noAccount}{" "}
        <Link href={`/${locale}/sign-up${query}`} className="text-link underline-offset-2 hover:underline">
          {t.auth.signUp}
        </Link>
      </p>
    </form>
  )
}

export function SignUpForm({ locale, t }: Props) {
  const query = useNextQuery()
  const [state, action, pending] = useActionState(signUpAction, {})
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <NextField />
      <Notice state={state} />
      <TextField name="name" label={t.auth.name} autoComplete="name" required size="lg" defaultValue={state.values?.name ?? ""} />
      <TextField
        name="email"
        type="email"
        label={t.auth.email}
        autoComplete="email"
        inputMode="email"
        required
        size="lg"
        defaultValue={state.values?.email ?? ""}
      />
      <TextField name="password" type="password" label={t.auth.password} hint={t.auth.passwordHint} autoComplete="new-password" required size="lg" />
      <TextField name="confirmedPassword" type="password" label={t.auth.confirmPassword} autoComplete="new-password" required size="lg" />
      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending} loadingLabel={t.common.working}>
        {t.auth.signUp}
      </Button>
      <p className="body-sm text-center text-ink-muted">
        {t.auth.haveAccount}{" "}
        <Link href={`/${locale}/sign-in${query}`} className="text-link underline-offset-2 hover:underline">
          {t.auth.signIn}
        </Link>
      </p>
    </form>
  )
}

export function VerifyForm({ locale, t }: Props) {
  const email = useSearchParams().get("email") ?? ""
  const [state, action, pending] = useActionState(verifyAction, {})
  const [resend, resendAction, resending] = useActionState(resendCodeAction, {})
  return (
    <div className="flex flex-col gap-4">
      <p className="body text-ink-muted">{format(t.auth.verifyDesc, { email })}</p>
      <Notice state={state.error ? state : resend} />
      <form action={action} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="email" value={email} />
        <NextField />
        <TextField
          name="otp"
          label={t.auth.code}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={6}
          required
          size="lg"
          className="[&_input]:tracking-[0.3em]"
        />
        <Button type="submit" variant="primary" size="lg" fullWidth loading={pending} loadingLabel={t.common.working}>
          {t.auth.verify}
        </Button>
      </form>
      <form action={resendAction}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="email" value={email} />
        <Button type="submit" variant="ghost" size="lg" fullWidth loading={resending} loadingLabel={t.common.working}>
          {t.auth.resend}
        </Button>
      </form>
    </div>
  )
}

export function ForgotPasswordForm({ locale, t }: Props) {
  const [state, action, pending] = useActionState(forgotPasswordAction, {})
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <Notice state={state} />
      <TextField
        name="email"
        type="email"
        label={t.auth.email}
        autoComplete="email"
        inputMode="email"
        required
        size="lg"
        defaultValue={state.values?.email ?? ""}
      />
      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending} loadingLabel={t.common.working}>
        {t.auth.sendResetLink}
      </Button>
      <Link href={`/${locale}/sign-in`} className="body-sm flex min-h-11 items-center justify-center text-link underline-offset-2 hover:underline">
        {t.auth.backToSignIn}
      </Link>
    </form>
  )
}

/** Opened from the link in the email, which carries the address and a one-time token. */
export function ResetPasswordForm({ locale, t }: Props) {
  const params = useSearchParams()
  const [state, action, pending] = useActionState(resetPasswordAction, {})
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={params.get("token") ?? ""} />
      <Notice state={state} />
      <TextField name="email" type="email" label={t.auth.email} autoComplete="username" readOnly size="lg" value={params.get("email") ?? ""} />
      <TextField name="password" type="password" label={t.auth.newPassword} hint={t.auth.passwordHint} autoComplete="new-password" required size="lg" />
      <TextField name="confirmedPassword" type="password" label={t.auth.confirmPassword} autoComplete="new-password" required size="lg" />
      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending} loadingLabel={t.common.working}>
        {t.auth.saveNewPassword}
      </Button>
      <Link href={`/${locale}/forgot-password`} className="body-sm flex min-h-11 items-center justify-center text-link underline-offset-2 hover:underline">
        {t.auth.newResetLink}
      </Link>
    </form>
  )
}
