import { createHmac } from "node:crypto"
import { describe, expect, it } from "vitest"
import { clientIpHeaders, signClientIp, visitorIp } from "./client-ip"
import { deviceName } from "./device-name"
import { safeNext } from "./safe-next"
import { errorCode } from "./api-core"
import { ACCESS_COOKIE, REFRESH_COOKIE, expiresSoon, jwtExp, tokenCookieOptions, writeRequestSession, writeSession, clearSession } from "./session-cookies"

const jwt = (payload: object) => `h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.sig`

describe("session cookies", () => {
  it("reads exp without verifying and decides when to refresh", () => {
    const now = 1_800_000_000_000
    const t = jwt({ exp: now / 1000 + 300 })
    expect(jwtExp(t)).toBe(now / 1000 + 300)
    expect(expiresSoon(t, 60, now)).toBe(false)
    expect(expiresSoon(t, 600, now)).toBe(true)
    expect(expiresSoon("garbage", 60, now)).toBe(true)
    expect(expiresSoon(undefined, 60, now)).toBe(true)
  })

  it("sets HttpOnly, SameSite=Lax cookies that expire with their token", () => {
    const t = jwt({ exp: 2_000_000_000 })
    const o = tokenCookieOptions(t, true)
    expect(o).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" })
    expect(o.expires.getTime()).toBe(2_000_000_000_000)
    expect(tokenCookieOptions(t, false).secure).toBe(false)
  })

  it("writes and clears both tokens", () => {
    const set: Record<string, string> = {}
    const jar = { set: (n: string, v: string) => (set[n] = v), delete: (n: string) => delete set[n] }
    writeSession(jar, { accessToken: jwt({ exp: 1 }), refreshToken: jwt({ exp: 2 }) })
    expect(Object.keys(set).sort()).toEqual([ACCESS_COOKIE, REFRESH_COOKIE].sort())
    clearSession(jar)
    expect(set).toEqual({})
    writeRequestSession(jar, { accessToken: "a", refreshToken: "r" })
    expect(set).toEqual({ [ACCESS_COOKIE]: "a", [REFRESH_COOKIE]: "r" })
  })
})

describe("forwarded client IP", () => {
  it("signs exactly like the API verifies: HMAC-SHA256(secret, '<t>.<ip>')", () => {
    const secret = "s".repeat(40)
    const expected = createHmac("sha256", secret).update("1800000000.203.0.113.7").digest("hex")
    expect(signClientIp("203.0.113.7", secret, 1_800_000_000)).toBe(`t=1800000000,v1=${expected}`)
  })

  it("takes the first X-Forwarded-For hop and adds nothing without a secret", () => {
    const h: Record<string, string> = { "x-forwarded-for": "203.0.113.7, 10.0.0.1" }
    expect(visitorIp((n) => h[n])).toBe("203.0.113.7")
    expect(visitorIp((n) => ({ "x-real-ip": "198.51.100.2" })[n as "x-real-ip"])).toBe("198.51.100.2")
    expect(clientIpHeaders("203.0.113.7", "")).toEqual({})
    expect(Object.keys(clientIpHeaders("203.0.113.7", "s".repeat(40)))).toEqual(["x-damra-client-ip", "x-damra-signature"])
  })
})

describe("safeNext", () => {
  it("allows in-app locale-relative paths only", () => {
    expect(safeNext("/learn")).toBe("/learn")
    expect(safeNext("/play/123?x=1")).toBe("/play/123?x=1")
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "evil", "/km/learn", "", null, 5]) expect(safeNext(bad)).toBeNull()
  })
})

describe("deviceName", () => {
  it("labels common phones and browsers", () => {
    expect(deviceName("Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36")).toBe("Chrome on Android")
    expect(deviceName("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1")).toBe("Safari on iOS")
    expect(deviceName("Mozilla/5.0 (Linux; Android 13) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36")).toBe("Samsung Internet on Android")
    expect(deviceName(null)).toBe("Web browser")
  })
})

describe("errorCode", () => {
  it("reads the first machine-readable code", () => {
    expect(errorCode([{ code: "TOKEN_SUPERSEDED", message: "x" }])).toBe("TOKEN_SUPERSEDED")
    expect(errorCode({ code: "EMAIL_NOT_VERIFIED" })).toBe("EMAIL_NOT_VERIFIED")
    expect(errorCode("Unauthenticated")).toBeUndefined()
  })
})
