"use server"

import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import km from "@/i18n/km"
import en from "@/i18n/en"
import { isLocale, type Locale } from "@/i18n/config"
import { ApiError, errorCode } from "@/lib/api-core"
import { apiMessage } from "@/lib/action-utils"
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

/** `?email=…&next=…`: keeps the page a shared link pointed to until the player is signed in. */
function authQuery(fd: FormData, params: Record<string, string>) {
  const next = safeNext(fd.get("next"))
  return new URLSearchParams({ ...params, ...(next ? { next } : {}) })
}

const field = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim()

function context(fd: FormData) {
  const raw = fd.get("locale")
  const locale: Locale = isLocale(raw) ? raw : "km"
  return { locale, t: locale === "km" ? km : en }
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
      redirect(`/${locale}/verify?${authQuery(fd, { email })}`)
    }
    return { error: apiMessage(e, locale, t), values }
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
      body: { name, email, password, confirmed_password: confirmed, locale },
    })
  } catch (e) {
    return { error: apiMessage(e, locale, t), values }
  }
  redirect(`/${locale}/verify?${authQuery(fd, { email })}`)
}

export async function verifyAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = context(fd)
  const email = field(fd, "email")
  const otp = field(fd, "otp").replace(/\s+/g, "")
  if (!/^\d{6}$/.test(otp)) return { error: t.errors.codeFormat }
  try {
    await publicApi("/mobile/auth/verify-email", { body: { email, otp } })
  } catch (e) {
    return { error: apiMessage(e, locale, t) }
  }
  redirect(`/${locale}/sign-in?${authQuery(fd, { email, verified: "1" })}`)
}

export async function resendCodeAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = context(fd)
  try {
    await publicApi("/mobile/auth/resend-otp", { body: { email: field(fd, "email"), locale } })
    return { notice: t.auth.resent }
  } catch (e) {
    return { error: apiMessage(e, locale, t) }
  }
}

export async function forgotPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = context(fd)
  const email = field(fd, "email")
  if (!email) return { error: t.errors.emailRequired }
  try {
    await publicApi("/mobile/auth/forgot-password", { body: { email, locale } })
    return { notice: t.auth.resetSent }
  } catch (e) {
    return { error: apiMessage(e, locale, t), values: { email } }
  }
}

export async function resetPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const { locale, t } = context(fd)
  const email = field(fd, "email")
  const password = String(fd.get("password") ?? "")
  const confirmed = String(fd.get("confirmedPassword") ?? "")
  if (!password) return { error: t.errors.passwordRequired }
  if (password !== confirmed) return { error: t.errors.passwordsDiffer }
  try {
    await publicApi("/mobile/auth/reset-password", {
      body: { email, token: field(fd, "token"), new_password: password, confirm_password: confirmed, locale },
    })
  } catch (e) {
    return { error: apiMessage(e, locale, t) }
  }
  // Every device was signed out, this one included.
  clearSession(await cookies())
  redirect(`/${locale}/sign-in?${new URLSearchParams({ email, reset: "1" })}`)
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
