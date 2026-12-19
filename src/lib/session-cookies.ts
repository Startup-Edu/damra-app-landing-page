/**
 * Session cookies of the PWA. The API's tokens never reach browser JavaScript:
 * they live in HttpOnly cookies and are sent to the API only by our server.
 * Pure helpers — used by proxy.ts, Server Actions and tests.
 */
export const ACCESS_COOKIE = "dp_at"
export const REFRESH_COOKIE = "dp_rt"

export interface SessionTokens {
  accessToken: string
  refreshToken: string
}

/** `exp` (unix seconds) of a JWT, without verifying it — only for deciding when to refresh. */
export function jwtExp(token: string | undefined | null): number | null {
  if (!token) return null
  const part = token.split(".")[1]
  if (!part) return null
  try {
    const json = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=")))
    return typeof json.exp === "number" ? json.exp : null
  } catch {
    return null
  }
}

/** True when the token is missing, unreadable, or expires within `skewSeconds`. */
export function expiresSoon(token: string | undefined | null, skewSeconds = 60, nowMs = Date.now()): boolean {
  const exp = jwtExp(token)
  return exp === null || exp * 1000 - nowMs <= skewSeconds * 1000
}

export interface CookieOptions {
  httpOnly: boolean
  secure: boolean
  sameSite: "lax"
  path: string
  expires: Date
}

/** Cookie attributes for a token: expires with the token itself. */
export function tokenCookieOptions(token: string, isProd = process.env.NODE_ENV === "production"): CookieOptions {
  const exp = jwtExp(token)
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    expires: new Date(exp ? exp * 1000 : Date.now() + 15 * 60_000),
  }
}

/** Anything with Next's cookie `set` / `delete` (request/response cookies, `cookies()`). */
interface CookieJar {
  set(name: string, value: string, options?: Partial<CookieOptions>): unknown
  delete(name: string): unknown
}

export function writeSession(jar: CookieJar, tokens: SessionTokens) {
  jar.set(ACCESS_COOKIE, tokens.accessToken, tokenCookieOptions(tokens.accessToken))
  jar.set(REFRESH_COOKIE, tokens.refreshToken, tokenCookieOptions(tokens.refreshToken))
}

/** Same tokens onto an incoming request's cookies (proxy.ts), which take only name/value. */
export function writeRequestSession(jar: { set(name: string, value: string): unknown }, tokens: SessionTokens) {
  jar.set(ACCESS_COOKIE, tokens.accessToken)
  jar.set(REFRESH_COOKIE, tokens.refreshToken)
}

export function clearSession(jar: CookieJar) {
  jar.delete(ACCESS_COOKIE)
  jar.delete(REFRESH_COOKIE)
}
