"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { deleteAvatar, revokeOtherSessions, revokeSession, uploadAvatar } from "@/server/mobile"
import { failureCode, formLocale, formText } from "@/lib/action-utils"
import { noticePath } from "@/lib/flash"

const MAX_AVATAR_BYTES = 3 * 1024 * 1024
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"])

/** Uploads the player's private avatar (JPEG/PNG/WebP, max 3 MB). */
export async function uploadAvatarAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const target = `/${locale}/me`
  const file = fd.get("file")
  if (!(file instanceof File) || file.size === 0) redirect(noticePath(target, "error", "avatar-invalid"))
  if (!ALLOWED_TYPES.has(file.type)) redirect(noticePath(target, "error", "avatar-invalid"))
  if (file.size > MAX_AVATAR_BYTES) redirect(noticePath(target, "error", "avatar-too-large"))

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
  const target = `/${locale}/me`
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
