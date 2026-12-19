import { unstable_rethrow } from "next/navigation"
import { ApiError } from "./api-core"
import { isLocale, type Locale } from "@/i18n/config"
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
