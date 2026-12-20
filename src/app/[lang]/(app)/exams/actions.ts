"use server"

import { revalidatePath } from "next/cache"
import { redirect, unstable_rethrow } from "next/navigation"
import km from "@/i18n/km"
import en from "@/i18n/en"
import { isLocale } from "@/i18n/config"
import { ApiError, errorCode } from "@/lib/api-core"
import { apiMessage, failureCode, formLocale, formText } from "@/lib/action-utils"
import { noticePath } from "@/lib/flash"
import { getExamSession, joinExamByCode, registerForExam, setExamName, submitExamAnswer } from "@/server/mobile"
import type { ExamAnswerResult } from "@/features/exams/types"

const MIN_NAME = 2

export async function joinExamAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const code = formText(fd, "code").slice(0, 20)
  const name = formText(fd, "fullName")
  const again = `/${locale}/exams/join`
  if (name.length < MIN_NAME) redirect(noticePath(again, "error", "exam-name-short", { code }))
  let examId: string
  try {
    examId = (await joinExamByCode(locale, code, name)).examId
  } catch (error) {
    const flash = failureCode(error, (e) => {
      const detail = errorCode(e.details)
      if (detail === "over") return "exam-over"
      if (detail === "full") return "exam-full"
      return e.status === 404 || e.status === 400 ? "exam-bad-code" : "generic"
    })
    redirect(noticePath(again, "error", flash, { code }))
  }
  revalidatePath(`/${locale}/compete`)
  revalidatePath(`/${locale}`)
  redirect(noticePath(`/${locale}/exams/${examId}`, "flash", "exam-joined"))
}

/** Signs up from the school's list. */
export async function registerExamAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const examId = formText(fd, "examId")
  const page = `/${locale}/exams/${examId}`
  try {
    await registerForExam(locale, examId)
  } catch (error) {
    const flash = failureCode(error, (e) => {
      const detail = errorCode(e.details)
      if (detail === "full") return "exam-full"
      if (detail === "closed") return "exam-closed"
      return detail === "wrong_grade" ? "exam-wrong-grade" : "generic"
    })
    redirect(noticePath(page, "error", flash))
  }
  revalidatePath(`/${locale}/compete`)
  revalidatePath(`/${locale}`)
  redirect(noticePath(page, "flash", "exam-joined"))
}

export async function examNameAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  const examId = formText(fd, "examId")
  const name = formText(fd, "fullName")
  const page = `/${locale}/exams/${examId}`
  if (name.length < MIN_NAME) redirect(noticePath(page, "error", "exam-name-short"))
  try {
    await setExamName(locale, examId, name)
  } catch (error) {
    redirect(noticePath(page, "error", failureCode(error, () => "generic")))
  }
  redirect(page)
}

const MOVED_ON = new Set(["out_of_order", "finished", "time_up", "not_running"])

/** Stores one answer. Answers with a result, never a redirect, so a lost connection keeps the question on screen. */
export async function answerExamAction(rawLocale: string, examId: string, questionId: string, answer: unknown): Promise<ExamAnswerResult> {
  const locale = isLocale(rawLocale) ? rawLocale : "km"
  try {
    const data = await submitExamAnswer(locale, examId, questionId, answer)
    return {
      ok: true,
      progress: {
        question: data.nextQuestion,
        index: data.currentQuestionIndex,
        remainingSeconds: data.remainingSeconds,
        finished: data.isFinished,
        coinsEarned: data.coinsEarned,
      },
    }
  } catch (error) {
    unstable_rethrow(error)
    // Already stored (the reply was lost on the way) or out of time: continue where the server says.
    if (error instanceof ApiError && MOVED_ON.has(errorCode(error.details) ?? "")) {
      try {
        const s = await getExamSession(locale, examId)
        const finished = s.myStatus === "COMPLETED" && s.currentQuestionIndex >= s.totalQuestions
        return {
          ok: true,
          progress: { question: s.currentQuestion, index: s.currentQuestionIndex, remainingSeconds: s.remainingSeconds, finished, coinsEarned: 0 },
        }
      } catch (second) {
        unstable_rethrow(second)
      }
    }
    return { ok: false, message: apiMessage(error, locale, locale === "km" ? km : en) }
  }
}
