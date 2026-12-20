"use server"

import { revalidatePath } from "next/cache"
import { redirect, unstable_rethrow } from "next/navigation"
import km from "@/i18n/km"
import en from "@/i18n/en"
import { isLocale } from "@/i18n/config"
import { ApiError, errorCode } from "@/lib/api-core"
import { apiMessage, failureCode, formLocale, formText } from "@/lib/action-utils"
import { noticePath } from "@/lib/flash"
import { createBattle, getBattle, joinBattle, leaveBattle, startBattle, submitBattleAnswer } from "@/server/mobile"
import type { BattleActionResult, BattleAnswerResult } from "@/features/battles/types"

/** Opens a room: from the form, or "Play again" with the last battle's settings. */
export async function createBattleAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  let battleId: string
  try {
    const battle = await createBattle(locale, {
      categoryId: formText(fd, "categoryId"),
      packageId: formText(fd, "packageId"),
      questions: Number(formText(fd, "questions")),
      players: Number(formText(fd, "players")),
    })
    battleId = battle.battleId
  } catch (error) {
    const code = failureCode(error, (e) => (errorCode(e.details) === "no_questions" ? "battle-no-questions" : e.status === 403 ? "package-locked" : "generic"))
    redirect(noticePath(`/${locale}/battles/new`, "error", code))
  }
  revalidatePath(`/${locale}/compete`)
  redirect(`/${locale}/battles/${battleId}`)
}

export async function joinBattleAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  // Typed from a friend's screen: spaces and dashes don't matter.
  const code = formText(fd, "code").replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 8)
  let battleId: string
  try {
    battleId = (await joinBattle(locale, code)).battleId
  } catch (error) {
    const flash = failureCode(error, (e) => {
      const detail = errorCode(e.details)
      if (detail === "full") return "battle-full"
      if (detail === "closed") return "battle-closed"
      return e.status === 404 || e.status === 400 ? "battle-not-found" : "generic"
    })
    redirect(noticePath(`/${locale}/battles/join`, "error", flash, { code }))
  }
  revalidatePath(`/${locale}/compete`)
  redirect(`/${locale}/battles/${battleId}`)
}

/** Leaves the waiting room; the host closes it for everyone. */
export async function leaveBattleAction(fd: FormData): Promise<void> {
  const locale = formLocale(fd)
  try {
    await leaveBattle(locale, formText(fd, "battleId"))
  } catch (error) {
    redirect(noticePath(`/${locale}/compete`, "error", failureCode(error, () => "generic")))
  }
  revalidatePath(`/${locale}/compete`)
  redirect(noticePath(`/${locale}/compete`, "flash", "battle-left"))
}

/** Runs a battle call for the screen that stays open: answers with the new state or a message, never a redirect. */
async function inRoom<T>(rawLocale: string, call: (locale: string) => Promise<T>): Promise<T | { ok: false; message: string }> {
  const locale = isLocale(rawLocale) ? rawLocale : "km"
  try {
    return await call(locale)
  } catch (error) {
    unstable_rethrow(error)
    return { ok: false, message: apiMessage(error, locale, locale === "km" ? km : en) }
  }
}

export async function startBattleAction(rawLocale: string, battleId: string): Promise<BattleActionResult> {
  return inRoom(rawLocale, async (locale) => ({ ok: true, battle: await startBattle(locale, battleId) }))
}

export async function giveUpBattleAction(rawLocale: string, battleId: string): Promise<BattleActionResult> {
  return inRoom(rawLocale, async (locale) => {
    await leaveBattle(locale, battleId)
    return { ok: true, battle: await getBattle(locale, battleId) }
  })
}

const MOVED_ON = new Set(["out_of_order", "finished", "not_running"])

export async function answerBattleAction(rawLocale: string, battleId: string, questionId: string, answer: unknown): Promise<BattleAnswerResult> {
  return inRoom(rawLocale, async (locale): Promise<BattleAnswerResult> => {
    try {
      return { ok: true, answer: await submitBattleAnswer(locale, battleId, questionId, answer) }
    } catch (error) {
      // Already answered (the reply was lost on the way) or the battle has ended: show where things stand.
      if (error instanceof ApiError && MOVED_ON.has(errorCode(error.details) ?? "")) return { ok: true, battle: await getBattle(locale, battleId) }
      throw error
    }
  })
}
