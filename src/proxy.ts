import { NextResponse, type NextRequest } from "next/server"
import { isLocale, LOCALE_COOKIE, negotiateLocale } from "@/i18n/config"
import { refreshSession } from "@/lib/api-core"
import { clientIpHeaders, visitorIp } from "@/lib/client-ip"
import { ACCESS_COOKIE, REFRESH_COOKIE, clearSession, expiresSoon, writeRequestSession, writeSession } from "@/lib/session-cookies"

/** Pages a signed-out visitor may open (after the locale segment). */
const PUBLIC_PATHS = ["/landing", "/welcome", "/sign-in", "/sign-up", "/verify", "/offline"]
/** Public pages a signed-in player is sent away from. */
const GUEST_ONLY = ["/welcome", "/sign-in", "/sign-up", "/verify"]

const matches = (rest: string, list: string[]) => list.some((p) => rest === p || rest.startsWith(`${p}/`))

/**
 * Runs before every page request:
 * 1. adds the locale segment (/km or /en) when it's missing;
 * 2. shows signed-out visitors the landing page at /km and /en, sends them to /welcome from any
 *    other player page, and sends signed-in players away from the auth pages;
 * 3. refreshes the access token shortly before it expires — Server Components
 *    can't set cookies, so this is the one place that can — and passes the new
 *    token to this same request.
 */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  const first = pathname.split("/")[1]

  if (!isLocale(first)) {
    const locale = negotiateLocale(req.cookies.get(LOCALE_COOKIE)?.value, req.headers.get("accept-language"))
    const url = req.nextUrl.clone()
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`
    return NextResponse.redirect(url)
  }

  const locale = first
  const rest = pathname.slice(locale.length + 1) || "/"
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value
  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value
  const remember = (res: NextResponse) => {
    if (req.cookies.get(LOCALE_COOKIE)?.value !== locale) {
      res.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" })
    }
    return res
  }
  const to = (path: string, params?: Record<string, string>) => {
    const url = req.nextUrl.clone()
    url.pathname = `/${locale}${path}`
    url.search = params ? `?${new URLSearchParams(params)}` : ""
    return remember(NextResponse.redirect(url))
  }

  if (!refreshToken) {
    if (rest === "/") {
      const url = req.nextUrl.clone()
      url.pathname = `/${locale}/landing`
      return remember(NextResponse.rewrite(url))
    }
    if (matches(rest, PUBLIC_PATHS)) return remember(NextResponse.next())
    return to("/welcome", { next: `${rest}${search}` })
  }

  if (matches(rest, GUEST_ONLY)) return to("/")

  if (expiresSoon(accessToken, 60)) {
    const ip = visitorIp((n) => req.headers.get(n))
    const result = await refreshSession(refreshToken, clientIpHeaders(ip))
    if (result.ok) {
      // Hand the new tokens to this request (so Server Components see them) and to the browser.
      writeRequestSession(req.cookies, result)
      const res = NextResponse.next({ request: { headers: req.headers } })
      writeSession(res.cookies, result)
      return remember(res)
    }
    if (result.reason === "invalid") {
      const res = to("/sign-in", { reason: "session" })
      clearSession(res.cookies)
      return res
    }
    // "superseded": a parallel request already refreshed; "unavailable": API down —
    // continue; the page shows its own error or offline state.
  }

  return remember(NextResponse.next())
}

export const config = {
  matcher: [
    // Pages only: skip Next internals, the service worker, the manifest, icons and files with extensions.
    "/((?!_next/|icons/|sw\\.js|manifest\\.webmanifest|favicon\\.ico|robots\\.txt|.*\\.[a-z0-9]+$).*)",
  ],
}
