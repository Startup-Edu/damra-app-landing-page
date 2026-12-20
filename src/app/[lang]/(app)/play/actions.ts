"use server"

import { unstable_rethrow } from "next/navigation"
import km from "@/i18n/km"
import en from "@/i18n/en"
import { isLocale } from "@/i18n/config"
import { ApiError } from "@/lib/api-core"
import { submitAnswer } from "@/server/mobile"
import type { AnswerActionResult } from "@/features/play/types"

/**
 * Grades one answer. Returns a result object (the client shows an inline error)
 * instead of redirecting, so a flaky answer doesn't lose the quiz screen.
 * No revalidation: an action-triggered route refresh would unmount the finished
 * quiz and replace it with "no active session". Every read is `no-store`, so
 * the next navigation fetches fresh stats anyway.
 */
export async function answerQuestionAction(locale: string, sessionId: string, questionId: string, answer: unknown): Promise<AnswerActionResult> {
  const language = isLocale(locale) ? locale : "km"
  const t = language === "km" ? km : en
  try {
    const data = await submitAnswer(language, sessionId, questionId, answer)
    return { ok: true, data }
  } catch (error) {
    unstable_rethrow(error)
    return { ok: false, message: error instanceof ApiError ? (error.status === 0 ? t.errors.unreachable : error.localized(language)) : t.errors.generic }
  }
}
