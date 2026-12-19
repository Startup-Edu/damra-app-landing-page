/**
 * Validates a post-sign-in destination: only an in-app path (after the locale),
 * never another origin ("//evil", "/\\evil", "https://…") — no open redirects.
 */
export function safeNext(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null
  if (/^\/(km|en)(\/|$)/.test(value)) return null // must be locale-relative
  if (value.length > 300) return null
  return value
}
