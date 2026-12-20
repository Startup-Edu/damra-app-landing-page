/**
 * Calls the shared Damra mobile API (/api/mobile/*), server-side only — the
 * same endpoints native apps use. No Next.js imports here, so proxy.ts,
 * Server Components, Server Actions and tests can all use it.
 */
export const API_URL = (process.env.DAMRA_API_URL ?? "http://localhost:3000/api").replace(/\/+$/, "")

/** The API's response envelope (camelCase on mobile routes). */
export interface Envelope<T> {
  success: boolean
  code: number
  message: string
  messageKh?: string
  data: T
  error?: unknown
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly messageKh: string | undefined,
    readonly details?: unknown,
  ) {
    super(message)
    this.name = "ApiError"
  }

  /** The message in the player's language when the API sent one. */
  localized(locale: "km" | "en"): string {
    return locale === "km" && this.messageKh ? this.messageKh : this.message
  }
}

export interface ApiCall {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  /** JSON body (sent snake_case-agnostic: the API camelizes request keys). */
  body?: unknown
  formData?: FormData
  accessToken?: string
  headers?: Record<string, string>
  timeoutMs?: number
}

// shortcut: the free API host sleeps and takes up to a minute to wake; lower to 10 s once it is always on.
const API_TIMEOUT_MS = 60_000

export async function callApi<T>(path: string, call: ApiCall = {}): Promise<Envelope<T>> {
  const { method = call.body || call.formData ? "POST" : "GET", body, formData, accessToken, headers = {}, timeoutMs = API_TIMEOUT_MS } = call
  let res: Response
  try {
    res = await fetch(`${API_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      method,
      headers: {
        accept: "application/json",
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    })
  } catch (e) {
    throw new ApiError(0, e instanceof Error ? e.message : "Network error", undefined)
  }
  const json = (await res.json().catch(() => null)) as Partial<Envelope<T>> | null
  if (!res.ok || !json || json.success === false) {
    throw new ApiError(res.status, json?.message ?? `Request failed (${res.status})`, json?.messageKh, json?.error)
  }
  return json as Envelope<T>
}

/** First machine-readable code in an API error (`error: [{ code, message }]`). */
export function errorCode(details: unknown): string | undefined {
  const first = Array.isArray(details) ? details[0] : details
  return first && typeof first === "object" && "code" in first ? String((first as { code: unknown }).code) : undefined
}

/** Refresh outcome; `superseded` = another request refreshed this token a moment ago. */
export type RefreshResult =
  | { ok: true; accessToken: string; refreshToken: string }
  | { ok: false; reason: "invalid" | "superseded" | "unavailable" }

const refreshes = new Map<string, Promise<RefreshResult>>()

/**
 * Requests sent at the same moment (the page and its prefetches) share one refresh: the API
 * accepts each refresh token once, so a second call would leave its page without a session.
 * The answer is kept for 30 s, for requests that left the browser before the new cookies arrived.
 */
export function refreshSession(refreshToken: string, headers: Record<string, string> = {}): Promise<RefreshResult> {
  const known = refreshes.get(refreshToken)
  if (known) return known
  const refresh = requestRefresh(refreshToken, headers)
  refreshes.set(refreshToken, refresh)
  void refresh.then((r) => {
    if (r.ok) setTimeout(() => refreshes.delete(refreshToken), 30_000)
    else refreshes.delete(refreshToken)
  })
  return refresh
}

async function requestRefresh(refreshToken: string, headers: Record<string, string>): Promise<RefreshResult> {
  try {
    const r = await callApi<{ accessToken: string; refreshToken: string }>("/mobile/auth/refresh", {
      body: { refresh_token: refreshToken },
      headers,
      timeoutMs: 8_000,
    })
    return { ok: true, accessToken: r.data.accessToken, refreshToken: r.data.refreshToken }
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && errorCode(e.details) === "TOKEN_SUPERSEDED") return { ok: false, reason: "superseded" }
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return { ok: false, reason: "invalid" }
    return { ok: false, reason: "unavailable" }
  }
}
