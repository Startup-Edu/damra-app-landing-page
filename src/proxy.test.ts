// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { proxy } from "./proxy"

const jwt = (exp: number, id = "") => `h.${Buffer.from(JSON.stringify({ exp, id })).toString("base64url")}.sig`
const soon = () => Math.floor(Date.now() / 1000)
const fresh = () => ({ accessToken: jwt(soon() + 900, "new"), refreshToken: jwt(soon() + 9_000, "new") })

const visit = (path: string, cookies: Record<string, string> = {}) =>
  proxy(new NextRequest(`http://app.test${path}`, { headers: { cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ") } }))
const goesTo = (res: Response) => {
  const url = new URL(res.headers.get("location")!)
  return url.pathname + url.search
}
/** Every test has its own refresh token: answers are remembered per token. */
let n = 0
const refreshToken = () => jwt(soon() + 9_000, `t${++n}`)
const api = (status: number, body: object) => vi.fn(async () => Response.json(body, { status }))

beforeEach(() => vi.unstubAllGlobals())

describe("session refresh", () => {
  it("is shared by requests that arrive together: each gets the new tokens", async () => {
    const fetch = api(200, { success: true, data: fresh() })
    vi.stubGlobal("fetch", fetch)
    const cookies = { dp_rt: refreshToken() }
    const pages = await Promise.all([visit("/km/learn", cookies), visit("/km/me", cookies), visit("/km/compete", cookies)])
    expect(fetch).toHaveBeenCalledTimes(1)
    for (const page of pages) {
      expect(page.headers.get("location")).toBeNull()
      expect(page.headers.get("set-cookie")).toContain("dp_at=")
    }
    // A request that left the browser before the new cookies arrived.
    expect((await visit("/km/wallet", cookies)).headers.get("set-cookie")).toContain("dp_at=")
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it("opens the same page once more when another server has refreshed, then gives up without looping", async () => {
    vi.stubGlobal("fetch", api(401, { success: false, message: "x", error: [{ code: "TOKEN_SUPERSEDED", message: "x" }] }))
    const cookies = { dp_rt: refreshToken() }
    const first = await visit("/km/battles/1?x=2", cookies)
    expect(goesTo(first)).toBe("/km/battles/1?x=2")
    expect(first.headers.get("set-cookie")).toContain("dp_retry=1")
    const second = await visit("/km/battles/1?x=2", { ...cookies, dp_retry: "1" })
    expect(goesTo(second)).toBe("/km/sign-in?reason=session&next=%2Fbattles%2F1%3Fx%3D2")
    expect(second.headers.get("set-cookie")).toContain("dp_rt=;")
  })

  it("keeps the page when the session is over, and the session when the API is down", async () => {
    vi.stubGlobal("fetch", api(401, { success: false, message: "x" }))
    expect(goesTo(await visit("/en/exams/1", { dp_rt: refreshToken() }))).toBe("/en/sign-in?reason=session&next=%2Fexams%2F1")
    vi.stubGlobal("fetch", api(503, { success: false, message: "x" }))
    const down = await visit("/en/exams/1", { dp_rt: refreshToken() })
    expect(down.headers.get("location")).toBeNull()
    expect(down.headers.get("set-cookie") ?? "").not.toContain("dp_rt=;")
  })

  it("asks again when the API refused a token that looked valid, instead of bouncing between Home and sign-in", async () => {
    vi.stubGlobal("fetch", api(401, { success: false, message: "x" }))
    const ended = await visit("/en/sign-in?reason=session", { dp_rt: refreshToken(), dp_at: jwt(soon() + 900) })
    expect(goesTo(ended)).toBe("/en/sign-in?reason=session")
    expect(ended.headers.get("set-cookie")).toContain("dp_rt=;")
  })
})

describe("linked pages", () => {
  it("are kept for signed-out visitors, and opened when already signed in", async () => {
    expect(goesTo(await visit("/battles/join?code=ABC234"))).toBe("/km/battles/join?code=ABC234")
    expect(goesTo(await visit("/km/battles/join?code=ABC234"))).toBe("/km/welcome?next=%2Fbattles%2Fjoin%3Fcode%3DABC234")
    const signedIn = { dp_rt: refreshToken(), dp_at: jwt(soon() + 900) }
    expect(goesTo(await visit("/km/welcome?next=%2Fbattles%2Fjoin%3Fcode%3DABC234", signedIn))).toBe("/km/battles/join?code=ABC234")
    expect(goesTo(await visit("/km/welcome?next=%2F%2Fevil.com", signedIn))).toBe("/km")
    expect((await visit("/km/reset-password?token=1", signedIn)).headers.get("location")).toBeNull()
  })
})
