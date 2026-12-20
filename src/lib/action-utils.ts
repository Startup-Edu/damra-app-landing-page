import { unstable_rethrow } from "next/navigation"
import { ApiError } from "./api-core"
import { isLocale, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import type { FlashCode } from "./flash"

/** Locale hidden field posted by every action form; defaults to Khmer. */
export function formLocale(fd: FormData): Locale {
  const raw = fd.get("locale")
  return isLocale(raw) ? raw : "km"
}

/** Trimmed string field (empty when absent). */
export function formText(fd: FormData, name: string): string {
  return String(fd.get(name) ?? "").trim()
}

/**
 * Maps a failed API call to a flash code. Redirects and framework errors thrown
 * by `api()` (e.g. a 401 sign-in redirect) are rethrown untouched — catching
 * them here would swallow Next's redirect.
 */
export function failureCode(error: unknown, map: (apiError: ApiError) => FlashCode): FlashCode {
  unstable_rethrow(error)
  return error instanceof ApiError ? map(error) : "generic"
}

/** The API's message in the player's language (validation errors: the first field message), for forms that stay on screen. */
export function apiMessage(e: unknown, locale: Locale, t: Dictionary): string {
  if (!(e instanceof ApiError)) return t.errors.generic
  if (e.status === 0) return t.errors.unreachable
  const body = (e.details as { body?: Array<{ message?: string; messageKh?: string }> } | undefined)?.body?.[0]
  if (body?.message) return (locale === "km" && body.messageKh) || body.message
  return e.localized(locale) || t.errors.generic
}

/** A part of the page that may be missing: null when the API fails, so the rest still shows. */
export async function optional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise
  } catch (error) {
    unstable_rethrow(error)
    return null
  }
}
