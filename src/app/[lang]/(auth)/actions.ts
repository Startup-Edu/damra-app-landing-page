"use server"

import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import km from "@/i18n/km"
import en from "@/i18n/en"
import { isLocale, type Locale } from "@/i18n/config"
import { ApiError, errorCode } from "@/lib/api-core"
import { deviceName } from "@/lib/device-name"
import { safeNext } from "@/lib/safe-next"
import { ACCESS_COOKIE, clearSession, writeSession } from "@/lib/session-cookies"
import { api, publicApi } from "@/server/api"

export interface FormState {
  error?: string
  notice?: string
  /** Echo of non-secret fields, so the form keeps them after an error. */
  values?: Record<string, string>
}

const field = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim()

function context(fd: FormData) {
  const raw = fd.get("locale")
  const locale: Locale = isLocale(raw) ? raw : "km"
  return { locale, t: locale === "km" ? km : en }
}

/** The API's message in the player's language (validation errors: the first field message). */
function apiError(e: unknown, locale: Locale, fallback: string): string {
  if (!(e instanceof ApiError)) return fallback
  if (e.status === 0) return locale === "km" ? km.errors.offline : en.errors.offline
  const body = (e.details as { body?: Array<{ message?: string; messageKh?: string }> } | undefined)?.body?.[0]
  if (body?.message) return (locale === "km" && body.messageKh) || body.message
  return e.localized(locale) || fallback
}

export async function signInAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = context(fd)
  const email = field(fd, "email")
  const password = String(fd.get("password") ?? "")
  const values = { email }
  if (!email) return { error: t.errors.emailRequired, values }
  if (!password) return { error: t.errors.passwordRequired, values }

  let tokens: { accessToken: string; refreshToken: string }
  try {
    const ua = (await headers()).get("user-agent")
    const r = await publicApi<{ accessToken: string; refreshToken: string }>("/mobile/auth/login", {
      body: { email, password, client: "pwa", device_name: deviceName(ua) },
    })
    tokens = r.data
  } catch (e) {
    if (e instanceof ApiError && errorCode(e.details) === "EMAIL_NOT_VERIFIED") {
      redirect(`/${locale}/verify?${new URLSearchParams({ email })}`)
    }
    return { error: apiError(e, locale, t.errors.generic), values }
  }
  writeSession(await cookies(), tokens)
  redirect(`/${locale}${safeNext(fd.get("next")) ?? ""}`)
}

export async function signUpAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = context(fd)
  const name = field(fd, "name")
  const email = field(fd, "email")
  const password = String(fd.get("password") ?? "")
  const confirmed = String(fd.get("confirmedPassword") ?? "")
  const values = { name, email }
  if (!name) return { error: t.errors.nameRequired, values }
  if (!email) return { error: t.errors.emailRequired, values }
  if (!password) return { error: t.errors.passwordRequired, values }
  if (password !== confirmed) return { error: t.errors.passwordsDiffer, values }
  try {
    await publicApi("/mobile/auth/register", {
      body: { name, email, password, confirmed_password: confirmed },
    })
  } catch (e) {
    return { error: apiError(e, locale, t.errors.generic), values }
  }
  redirect(`/${locale}/verify?${new URLSearchParams({ email })}`)
}

export async function verifyAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = context(fd)
  const email = field(fd, "email")
  const otp = field(fd, "otp").replace(/\s+/g, "")
  if (!/^\d{6}$/.test(otp)) return { error: t.errors.codeFormat }
  try {
    await publicApi("/mobile/auth/verify-email", { body: { email, otp } })
  } catch (e) {
    return { error: apiError(e, locale, t.errors.generic) }
  }
  redirect(`/${locale}/sign-in?${new URLSearchParams({ email, verified: "1" })}`)
}

export async function resendCodeAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = context(fd)
  try {
    await publicApi("/mobile/auth/resend-otp", { body: { email: field(fd, "email") } })
    return { notice: t.auth.resent }
  } catch (e) {
    return { error: apiError(e, locale, t.errors.generic) }
  }
}

/** Signs out THIS device only (the player's other devices stay signed in). */
export async function signOutAction(fd: FormData): Promise<void> {
  const { locale } = context(fd)
  const jar = await cookies()
  if (jar.get(ACCESS_COOKIE)) {
    await api("/mobile/auth/logout", { method: "POST", locale }).catch(() => undefined)
  }
  clearSession(jar)
  redirect(`/${locale}/welcome`)
}
