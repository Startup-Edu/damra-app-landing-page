"use server"

import { revalidatePath } from "next/cache"
import { redirect, unstable_rethrow } from "next/navigation"
import km from "@/i18n/km"
import en from "@/i18n/en"
import { isLocale } from "@/i18n/config"
import { ApiError, errorCode } from "@/lib/api-core"
import { failureCode, formLocale, formText } from "@/lib/action-utils"
import { noticePath } from "@/lib/flash"
import { getContestSession, joinContest, submitContestAnswer } from "@/server/mobile"
import type { ContestAnswerActionResult } from "@/features/contests/types"

/** Pays the entry fee and returns to the contest with a notice. */
export async function joinContestAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const contestId = formText(fd, "contestId")
  const target = `/${locale}/contests/${contestId}`
  if (!contestId) redirect(noticePath(`/${locale}/contests`, "error", "generic"))

  try {
    await joinContest(locale, contestId)
    revalidatePath(target)
    revalidatePath(`/${locale}/contests`)
    revalidatePath(`/${locale}`)
    revalidatePath(`/${locale}/wallet`)
    redirect(noticePath(target, "flash", "contest-joined"))
  } catch (error) {
    const code = failureCode(error, (e) => {
      const detail = errorCode(e.details)
      if (detail === "INSUFFICIENT_COINS") return "contest-not-enough-coins"
      if (detail === "full") return "contest-full"
      if (detail === "closed" || e.status === 409) return "contest-closed"
      return "generic"
    })
    redirect(noticePath(target, "error", code))
  }
}

/**
 * Grades one contest answer. Returns an inline result (never redirects), so a
 * flaky answer does not unmount the attempt. No revalidation: an action-driven
 * refresh would replace the player mid-question. Next reads are `no-store`.
 */
export async function contestAnswerAction(
  locale: string,
  contestId: string,
  questionId: string,
  answer: unknown,
): Promise<ContestAnswerActionResult> {
  const language = isLocale(locale) ? locale : "km"
  const t = language === "km" ? km : en
  try {
    const data = await submitContestAnswer(language, contestId, questionId, answer)
    if (!data.isFinished && !data.nextQuestion) {
      // Older API responses may omit the next question; fetch it instead of
      // leaving the player on a dead screen.
      const session = await getContestSession(language, contestId)
      return {
        ok: true,
        data: {
          ...data,
          nextQuestion: session.currentQuestion,
          remainingSeconds: data.remainingSeconds ?? session.remainingSeconds,
        },
      }
    }
    return { ok: true, data }
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiError && errorCode(error.details) === "time_up") {
      return { ok: false, code: "time-up", message: t.contests.timeUpDesc }
    }
    return {
      ok: false,
      message: error instanceof ApiError ? (error.status === 0 ? t.errors.unreachable : error.localized(language)) : t.errors.generic,
    }
  }
}
