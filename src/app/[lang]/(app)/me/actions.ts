"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { redirect, unstable_rethrow } from "next/navigation"
import km from "@/i18n/km"
import en from "@/i18n/en"
import {
  changePassword,
  deleteAccount,
  deleteAvatar,
  renamePlayer,
  revokeOtherSessions,
  revokeSession,
  sendStudentId,
  uploadAvatar,
} from "@/server/mobile"
import { ApiError, errorCode } from "@/lib/api-core"
import { apiMessage, failureCode, formLocale, formText } from "@/lib/action-utils"
import { noticePath, type FlashCode } from "@/lib/flash"
import { clearSession } from "@/lib/session-cookies"
import type { FormState } from "../../(auth)/actions"

const MAX_PHOTO_BYTES = 3 * 1024 * 1024
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

/** The form's photo (JPEG/PNG/WebP, max 3 MB), or the code of what's wrong with it. */
function photoFrom(fd: FormData): File | FlashCode {
  const file = fd.get("file")
  if (!(file instanceof File) || file.size === 0 || !ALLOWED_TYPES.has(file.type)) return "avatar-invalid"
  return file.size > MAX_PHOTO_BYTES ? "avatar-too-large" : file
}

/** Uploads the player's private avatar. */
export async function uploadAvatarAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const target = `/${locale}/me/edit`
  const file = photoFrom(fd)
  if (typeof file === "string") redirect(noticePath(target, "error", file))

  try {
    await uploadAvatar(locale, file)
  } catch (error) {
    const code = failureCode(error, (e) => {
      if (e.status !== 400) return "generic"
      return /too large|size/i.test(e.message) ? "avatar-too-large" : "avatar-invalid"
    })
    redirect(noticePath(target, "error", code))
  }

  revalidatePath(target)
  revalidatePath(`/${locale}`)
  redirect(noticePath(target, "flash", "avatar-updated"))
}

/** Removes the avatar; a missing avatar is already the desired state. */
export async function removeAvatarAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const target = `/${locale}/me/edit`
  try {
    await deleteAvatar(locale)
  } catch (error) {
    const code = failureCode(error, (e) => (e.status === 404 ? "avatar-removed" : "generic"))
    if (code !== "avatar-removed") redirect(noticePath(target, "error", code))
  }
  revalidatePath(target)
  revalidatePath(`/${locale}`)
  redirect(noticePath(target, "flash", "avatar-removed"))
}

export async function renameAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const target = `/${locale}/me/edit`
  try {
    await renamePlayer(locale, formText(fd, "name"))
  } catch (error) {
    redirect(noticePath(target, "error", failureCode(error, (e) => (e.status === 400 ? "name-invalid" : "generic"))))
  }
  revalidatePath(`/${locale}/me`)
  redirect(noticePath(target, "flash", "name-updated"))
}

/** This device stays signed in; the API signs the others out. */
export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const locale = formLocale(fd)
  const t = locale === "km" ? km : en
  const current = String(fd.get("current") ?? "")
  const password = String(fd.get("password") ?? "")
  const confirmed = String(fd.get("confirmedPassword") ?? "")
  if (!current || !password) return { error: t.errors.passwordRequired }
  if (password !== confirmed) return { error: t.errors.passwordsDiffer }
  try {
    await changePassword(locale, current, password, confirmed)
    return { notice: t.me.passwordChanged }
  } catch (error) {
    unstable_rethrow(error)
    return { error: accountError(error, locale) }
  }
}

export async function deleteAccountAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const locale = formLocale(fd)
  const t = locale === "km" ? km : en
  const password = String(fd.get("password") ?? "")
  if (!password) return { error: t.errors.passwordRequired }
  try {
    await deleteAccount(locale, password)
  } catch (error) {
    unstable_rethrow(error)
    return { error: accountError(error, locale) }
  }
  clearSession(await cookies())
  redirect(`/${locale}/sign-in?deleted=1`)
}

function accountError(error: unknown, locale: "km" | "en"): string {
  const t = locale === "km" ? km : en
  return error instanceof ApiError && errorCode(error.details) === "wrong_password" ? t.errors.wrongPassword : apiMessage(error, locale, t)
}

/** Sends the student ID for checking. The photo is private and deleted once it has been checked. */
export async function sendStudentIdAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const target = `/${locale}/me/student-id`
  const fullName = formText(fd, "fullName")
  const gradeId = formText(fd, "gradeId")
  const photo = photoFrom(fd)
  if (fullName.length < 2 || !gradeId) redirect(noticePath(target, "error", "student-id-incomplete"))
  if (typeof photo === "string") redirect(noticePath(target, "error", photo))
  try {
    await sendStudentId(locale, { fullName, gradeId, photo })
  } catch (error) {
    redirect(noticePath(target, "error", failureCode(error, (e) => (e.status === 409 ? "student-id-pending" : e.status === 400 ? "student-id-incomplete" : "generic"))))
  }
  redirect(noticePath(target, "flash", "student-id-sent"))
}

/** Signs every other device out; this one stays signed in. */
export async function revokeOtherSessionsAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const target = `/${locale}/me/devices`
  let signedOut = 0
  try {
    const result = await revokeOtherSessions(locale)
    signedOut = result.signedOut
  } catch (error) {
    redirect(noticePath(target, "error", failureCode(error, () => "generic")))
  }
  revalidatePath(target)
  revalidatePath(`/${locale}/me`)
  redirect(noticePath(target, "flash", "devices-signed-out", { count: signedOut }))
}

/** Signs one non-current device out. */
export async function revokeSessionAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const sessionId = formText(fd, "sessionId")
  const target = `/${locale}/me/devices`
  if (!sessionId) redirect(noticePath(target, "error", "generic"))
  try {
    await revokeSession(locale, sessionId)
  } catch (error) {
    const code = failureCode(error, (e) => (e.status === 404 ? "device-signed-out" : "generic"))
    if (code !== "device-signed-out") redirect(noticePath(target, "error", code))
  }
  revalidatePath(target)
  revalidatePath(`/${locale}/me`)
  redirect(noticePath(target, "flash", "device-signed-out"))
}
