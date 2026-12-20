import "server-only"
import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { ApiError, callApi, type ApiCall, type Envelope } from "@/lib/api-core"
import { clientIpHeaders, visitorIp } from "@/lib/client-ip"
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/session-cookies"

export { ApiError } from "@/lib/api-core"

/** Signed player-IP headers for the current request (rate limiting on the API). */
export async function forwardedIpHeaders(): Promise<Record<string, string>> {
  // The signature is time-stamped: only ever compute it for a real request, never in a
  // prerender or runtime prefetch (player data isn't prefetched either).
  await connection()
  const h = await headers()
  return clientIpHeaders(visitorIp((n) => h.get(n)))
}

/**
 * Authenticated call to the mobile API for the signed-in player.
 * Reads request data (cookies/headers): call it inside a <Suspense> boundary
 * or a Server Action. A 401 sends the player to sign in.
 */
export async function api<T>(path: string, call: Omit<ApiCall, "accessToken"> & { locale?: string } = {}): Promise<Envelope<T>> {
  const jar = await cookies()
  const accessToken = jar.get(ACCESS_COOKIE)?.value
  const { locale = "km", ...rest } = call
  if (!accessToken) {
    // Still signed in, but the token could not be refreshed (API down): an error page, not a redirect loop.
    if (jar.has(REFRESH_COOKIE)) throw new ApiError(0, "The session could not be refreshed", undefined)
    redirect(`/${locale}/sign-in`)
  }
  try {
    return await callApi<T>(path, { ...rest, accessToken, headers: { ...(await forwardedIpHeaders()), ...rest.headers } })
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect(`/${locale}/sign-in?reason=session`)
    throw e
  }
}

/** Unauthenticated call (sign-in, sign-up, codes), with the player's IP forwarded. */
export async function publicApi<T>(path: string, call: Omit<ApiCall, "accessToken"> = {}): Promise<Envelope<T>> {
  return callApi<T>(path, { ...call, headers: { ...(await forwardedIpHeaders()), ...call.headers } })
}
