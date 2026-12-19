"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { startQuiz, unlockPackage } from "@/server/mobile"
import { failureCode, formLocale, formText } from "@/lib/action-utils"
import { noticePath, type FlashCode } from "@/lib/flash"

function learnPath(locale: string, categoryId: string): string {
  return categoryId ? `/${locale}/learn/${encodeURIComponent(categoryId)}` : `/${locale}/learn`
}

/** Starts (or resumes) the player's quiz, then opens the quiz screen. */
export async function startQuizAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const packageId = formText(fd, "packageId")
  const categoryId = formText(fd, "categoryId")
  if (!packageId) redirect(noticePath(learnPath(locale, categoryId), "error", "generic"))

  try {
    await startQuiz(locale, packageId)
  } catch (error) {
    const code = failureCode(error, (e) =>
      e.status === 403 ? "package-locked" : e.status === 422 ? "package-not-playable" : e.status === 404 ? "package-not-found" : "generic",
    )
    redirect(noticePath(learnPath(locale, categoryId), "error", code))
  }

  revalidatePath(`/${locale}`)
  revalidatePath(`/${locale}/learn`)
  redirect(`/${locale}/play/session`)
}

/** Spends coins to unlock a package (409 = already unlocked → success). */
export async function unlockPackageAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const packageId = formText(fd, "packageId")
  const categoryId = formText(fd, "categoryId")
  const target = learnPath(locale, categoryId)
  if (!packageId) redirect(noticePath(target, "error", "generic"))

  let errorCode: FlashCode | null = null
  try {
    await unlockPackage(locale, packageId)
  } catch (error) {
    const code = failureCode(error, (e) => (e.status === 400 ? "not-enough-coins" : e.status === 409 ? "package-unlocked" : e.status === 404 ? "package-not-found" : "generic"))
    if (code !== "package-unlocked") errorCode = code
  }

  revalidatePath(target)
  revalidatePath(`/${locale}/wallet`)
  revalidatePath(`/${locale}`)
  if (errorCode) redirect(noticePath(target, "error", errorCode))
  redirect(noticePath(target, "flash", "package-unlocked"))
}
