import { NextResponse, type NextRequest } from "next/server"
import { isLocale, LOCALE_COOKIE, negotiateLocale } from "@/i18n/config"
import { refreshSession } from "@/lib/api-core"
import { clientIpHeaders, visitorIp } from "@/lib/client-ip"
import { safeNext } from "@/lib/safe-next"
import { ACCESS_COOKIE, REFRESH_COOKIE, clearSession, expiresSoon, writeRequestSession, writeSession } from "@/lib/session-cookies"

/** Pages a signed-out visitor may open (after the locale segment). */
const PUBLIC_PATHS = ["/landing", "/welcome", "/sign-in", "/sign-up", "/verify", "/offline", "/forgot-password", "/reset-password"]
/** Public pages a signed-in player is sent away from. */
const GUEST_ONLY = ["/welcome", "/sign-in", "/sign-up", "/verify"]

/** Set while a page is being asked for again with the tokens another request just fetched. */
const RETRY_COOKIE = "dp_retry"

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
    const [target, query] = path.split("?")
    url.pathname = `/${locale}${target}`
    url.search = params ? `?${new URLSearchParams(params)}` : (query ?? "")
    return remember(NextResponse.redirect(url))
  }
  const here = `${rest}${search}`
  const next = safeNext(req.nextUrl.searchParams.get("next")) ?? "/"

  if (!refreshToken) {
    if (rest === "/") {
      const url = req.nextUrl.clone()
      url.pathname = `/${locale}/landing`
      return remember(NextResponse.rewrite(url))
    }
    if (matches(rest, PUBLIC_PATHS)) return remember(NextResponse.next())
    return to("/welcome", { next: here })
  }

  // The API turned the access token away (server/api.ts): only a refresh can tell whether the session is over.
  const rejected = rest === "/sign-in" && req.nextUrl.searchParams.get("reason") === "session"
  if (matches(rest, GUEST_ONLY) && !rejected) return to(next)

  if (rejected || expiresSoon(accessToken, 60)) {
    const ip = visitorIp((n) => req.headers.get(n))
    const result = await refreshSession(refreshToken, clientIpHeaders(ip))
    if (result.ok) {
      // Hand the new tokens to this request (so Server Components see them) and to the browser.
      writeRequestSession(req.cookies, result)
      const res = rejected ? to(next) : NextResponse.next({ request: { headers: req.headers } })
      writeSession(res.cookies, result)
      return remember(res)
    }
    // "superseded": a parallel request, on another server, has the new tokens. Once its answer
    // has reached the browser, the same page opens with them; a second miss means they were lost.
    const retried = req.cookies.has(RETRY_COOKIE)
    if (result.reason === "superseded" && !retried && expiresSoon(accessToken, 0)) {
      await new Promise((r) => setTimeout(r, 500))
      const res = NextResponse.redirect(req.nextUrl)
      res.cookies.set(RETRY_COOKIE, "1", { path: "/", maxAge: 10, httpOnly: true, sameSite: "lax" })
      return remember(res)
    }
    if (result.reason === "invalid" || (result.reason === "superseded" && retried && expiresSoon(accessToken, 0))) {
      const res = to("/sign-in", { reason: "session", ...(rejected || here === "/" ? {} : { next: here }) })
      clearSession(res.cookies)
      return res
    }
    // "unavailable": API down — continue; the page shows its own error or offline state.
  }

  return remember(NextResponse.next())
}

export const config = {
  matcher: [
    // Pages only: skip Next internals, the service worker, the manifest, icons and files with extensions.
    "/((?!_next/|icons/|sw\\.js|manifest\\.webmanifest|favicon\\.ico|robots\\.txt|.*\\.[a-z0-9]+$).*)",
  ],
}
