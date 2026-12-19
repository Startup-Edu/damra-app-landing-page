import { format } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"

/** Short codes actions put in `?flash=` (success) or `?error=` (failure). */
export const FLASH_CODES = [
  "reward-claimed",
  "contest-joined",
  "package-unlocked",
  "avatar-updated",
  "avatar-removed",
  "devices-signed-out",
  "device-signed-out",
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
  "generic",
] as const

export type FlashCode = (typeof FLASH_CODES)[number]

const ERROR_CODES = new Set<FlashCode>([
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
  "generic",
])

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
  const tone = ERROR_CODES.has(code) ? "danger" : "success"
  const messages: Record<FlashCode, string> = {
    "reward-claimed": t.flash.rewardClaimed,
    "contest-joined": t.flash.contestJoined,
    "contest-full": t.flash.contestFull,
    "contest-closed": t.flash.contestClosed,
    "contest-not-enough-coins": t.flash.contestNotEnoughCoins,
    "contest-time-up": t.flash.contestTimeUp,
    "contest-cancelled": t.flash.contestCancelled,
    "package-unlocked": t.flash.packageUnlocked,
    "avatar-updated": t.flash.avatarUpdated,
    "avatar-removed": t.flash.avatarRemoved,
    "devices-signed-out": t.flash.devicesSignedOut,
    "device-signed-out": t.flash.deviceSignedOut,
    "reward-already-claimed": t.flash.rewardAlreadyClaimed,
    "package-locked": t.flash.packageLocked,
    "not-enough-coins": t.flash.notEnoughCoins,
    "package-not-playable": t.flash.packageNotPlayable,
    "avatar-too-large": t.flash.avatarTooLarge,
    "avatar-invalid": t.flash.avatarInvalid,
    "no-active-session": t.flash.noActiveSession,
    "session-expired": t.flash.sessionExpired,
    "category-not-found": t.flash.categoryNotFound,
    "package-not-found": t.flash.packageNotFound,
    generic: t.flash.generic,
  }
  return { tone, text: format(messages[code], values) }
}
