import { format } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"

/**
 * Short codes actions put in `?flash=` (success) or `?error=` (failure).
 * The text of "contest-full" is `flash.contestFull` in both dictionaries.
 */
const SUCCESS_CODES = [
  "reward-claimed",
  "contest-joined",
  "package-unlocked",
  "avatar-updated",
  "avatar-removed",
  "devices-signed-out",
  "device-signed-out",
  "battle-left",
  "exam-joined",
  "name-updated",
  "student-id-sent",
] as const
const ERROR_CODES = [
  "contest-full",
  "contest-closed",
  "contest-not-enough-coins",
  "contest-time-up",
  "contest-cancelled",
  "reward-already-claimed",
  "package-locked",
  "not-enough-coins",
  "package-not-playable",
  "avatar-too-large",
  "avatar-invalid",
  "no-active-session",
  "session-expired",
  "category-not-found",
  "package-not-found",
  "battle-not-found",
  "battle-closed",
  "battle-full",
  "battle-no-questions",
  "exam-bad-code",
  "exam-over",
  "exam-full",
  "exam-closed",
  "exam-wrong-grade",
  "exam-name-short",
  "name-invalid",
  "student-id-pending",
  "student-id-incomplete",
  "generic",
] as const
export const FLASH_CODES = [...SUCCESS_CODES, ...ERROR_CODES] as const

export type FlashCode = (typeof FLASH_CODES)[number]

export function isFlashCode(value: unknown): value is FlashCode {
  return typeof value === "string" && (FLASH_CODES as readonly string[]).includes(value)
}

export interface FlashNotice {
  tone: "success" | "danger"
  text: string
}

/** Builds a redirect path carrying a localized success (`flash`) or failure (`error`) code. */
export function noticePath(path: string, kind: "flash" | "error", code: FlashCode, extra: Record<string, string | number> = {}): string {
  const query = new URLSearchParams({ [kind]: code })
  for (const [key, value] of Object.entries(extra)) query.set(key, String(value))
  return `${path}?${query.toString()}`
}

/** Localized message for a flash/error code; unknown codes render nothing. */
export function flashMessage(code: unknown, t: Dictionary, values: Record<string, string | number> = {}): FlashNotice | null {
  if (!isFlashCode(code)) return null
  const key = code.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()) as keyof Dictionary["flash"]
  return { tone: (SUCCESS_CODES as readonly string[]).includes(code) ? "success" : "danger", text: format(t.flash[key], values) }
}
