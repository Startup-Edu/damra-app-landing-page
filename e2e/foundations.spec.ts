import { readFile } from "node:fs/promises"
import { devices, expect, test } from "@playwright/test"

const devicesPixel = () => devices["Pixel 7"]
import { db, setOtp } from "./db"
import { MAIL_FILE } from "../playwright.config"

const API = "http://localhost:3100/api"
const email = `e2e-${Date.now()}@example.test`
const password = "Passw0rd!x"
const name = "Sokha Chan"

async function nativeLogin() {
  const r = await fetch(`${API}/mobile/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }), // an existing native app: no client fields
  })
  expect(r.status).toBe(200)
  return (await r.json()).data.accessToken as string
}

const nativeMe = async (token: string) =>
  (await fetch(`${API}/mobile/auth/me`, { headers: { authorization: `Bearer ${token}` } })).status

test.describe.configure({ mode: "serial" })

// Our error/notice banners (Next also renders a route announcer with role="alert").
const errorAlert = (page: import("@playwright/test").Page) => page.locator(".ds-alert[role=alert]").filter({ visible: true })
// Cache Components keeps recently visited pages mounted but hidden (<Activity>): only look at visible ones.
const field = (page: import("@playwright/test").Page, label: string, exact = false) => page.getByLabel(label, { exact }).filter({ visible: true })

test("signed-out visitors see the landing page; player pages send them to welcome", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveURL(/\/km$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "km")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("រៀនដូចអ្នកពូកែ")
  await expect(page.locator("#try")).toBeVisible()
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://damra.org/km")

  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")

  // The demo is the app's real question card, checked in the browser.
  const demo = page.locator("#try")
  await demo.getByRole("radio").nth(1).click()
  await demo.getByRole("button", { name: "Submit answer" }).click()
  await expect(demo.locator(".ds-alert")).toContainText("Correct")
  await demo.getByRole("button", { name: "Next question" }).click()
  await expect(demo.getByText("Put in order")).toBeVisible()

  await page.getByRole("main").getByRole("link", { name: "Get started" }).click()
  await expect(page).toHaveURL(/\/en\/sign-up$/)

  await page.goto("/km/wallet")
  await expect(page).toHaveURL(/\/km\/welcome\?next=%2Fwallet$/)
})

test("sign up → verify with the emailed code → sign in → home", async ({ page, context }) => {
  await page.goto("/km/welcome")
  await page.getByRole("link", { name: "ចាប់ផ្តើម" }).click()
  await expect(page).toHaveURL(/\/km\/sign-up$/)

  await field(page, "ឈ្មោះ").fill(name)
  await field(page, "អ៊ីមែល").fill(email)
  await field(page, "ពាក្យសម្ងាត់", true).fill(password)
  await field(page, "បញ្ជាក់ពាក្យសម្ងាត់").fill(password)
  await page.getByRole("button", { name: "បង្កើតគណនី" }).click()
  await expect(page).toHaveURL(/\/km\/verify\?email=/)
  await expect(page.getByText(email)).toBeVisible()
  // The email is in the language the player uses.
  const mail = JSON.parse(await readFile(MAIL_FILE, "utf8"))
  expect(mail.to).toBe(email)
  expect(mail.text).toContain("សូមបញ្ចូលលេខកូដនេះ")

  // Wrong code first: the API's Khmer message is shown.
  await setOtp(email, "123456")
  await field(page, "លេខកូដ").fill("000000")
  await page.getByRole("button", { name: "ផ្ទៀងផ្ទាត់" }).click()
  await expect(errorAlert(page)).toBeVisible()

  await field(page, "លេខកូដ").fill("123456")
  await page.getByRole("button", { name: "ផ្ទៀងផ្ទាត់" }).click()
  await expect(page).toHaveURL(/\/km\/sign-in\?.*verified=1/)
  await expect(page.getByRole("status").filter({ hasText: "អ៊ីមែលត្រូវបានផ្ទៀងផ្ទាត់" })).toBeVisible()

  // A native app signs in to the same account first.
  const nativeToken = await nativeLogin()

  await expect(field(page, "អ៊ីមែល")).toHaveValue(email)
  await field(page, "ពាក្យសម្ងាត់").fill("wrong-password")
  await page.getByRole("button", { name: "ចូល" }).click()
  await expect(errorAlert(page)).toBeVisible()

  await field(page, "ពាក្យសម្ងាត់").fill(password)
  await page.getByRole("button", { name: "ចូល" }).click()
  await expect(page).toHaveURL(/\/km$/)
  await expect(page.getByText(`សួស្តី ${name}`)).toBeVisible()

  // Tokens are HttpOnly: present in the jar, invisible to page JavaScript.
  const cookies = await context.cookies()
  const at = cookies.find((c) => c.name === "dp_at")
  expect(at?.httpOnly).toBe(true)
  expect(cookies.find((c) => c.name === "dp_rt")?.httpOnly).toBe(true)
  const visible = await page.evaluate(() => document.cookie)
  expect(visible).not.toContain("dp_at")
  expect(visible).not.toContain("dp_rt")

  // The PWA is its own device session; the native app is still signed in.
  const sessions = await db<{ client: string; device_name: string }>(
    `SELECT s.client, s.device_name FROM mobile_sessions s JOIN users u ON u.id = s.user_id WHERE u.email = $1 AND s.revoked_at IS NULL ORDER BY s.created_at`,
    [email],
  )
  expect(sessions.map((s) => s.client)).toEqual(["other", "pwa"])
  expect(sessions[1].device_name).toBe("Chrome on Android")
  expect(await nativeMe(nativeToken)).toBe(200)

  // Signed in → auth pages send you home.
  await page.goto("/km/sign-in")
  await expect(page).toHaveURL(/\/km$/)

  // Expired access token: proxy.ts refreshes it before the page renders.
  await context.clearCookies({ name: "dp_at" })
  await page.goto("/km/me")
  await expect(page.getByText(email)).toBeVisible()
  const refreshed = (await context.cookies()).find((c) => c.name === "dp_at")
  expect(refreshed?.value).toBeTruthy()

  // Theme survives a reload; language switch keeps the page.
  await field(page, "ងងឹត").check()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
  await page.reload()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
  await page.getByRole("link", { name: "English" }).click()
  await expect(page).toHaveURL(/\/en\/me$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  // The root layout remounts on the segment change; the saved theme must survive it.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")

  // Sign out: this device only.
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page).toHaveURL(/\/en\/welcome$/)
  expect((await context.cookies()).some((c) => c.name.startsWith("dp_") && c.name !== "dp_locale")).toBe(false)
  expect(await nativeMe(nativeToken)).toBe(200)
  const active = await db<{ client: string }>(
    `SELECT s.client FROM mobile_sessions s JOIN users u ON u.id = s.user_id WHERE u.email = $1 AND s.revoked_at IS NULL`,
    [email],
  )
  expect(active.map((s) => s.client)).toEqual(["other"])

  // The same address that was Home is the landing page again.
  await page.goto("/en")
  await expect(page.locator("#try")).toBeVisible()
})

test("the player's IP reaches the API, signed, for rate limiting and audit logs", async ({ browser }) => {
  const other = `e2e-ip-${Date.now()}@example.test`
  const ctx = await browser.newContext({ ...devicesPixel(), locale: "km-KH", extraHTTPHeaders: { "x-forwarded-for": "203.0.113.9" } })
  const page = await ctx.newPage()
  await page.goto("/km/sign-up")
  await field(page, "ឈ្មោះ").fill("IP Check")
  await field(page, "អ៊ីមែល").fill(other)
  await field(page, "ពាក្យសម្ងាត់", true).fill(password)
  await field(page, "បញ្ជាក់ពាក្យសម្ងាត់").fill(password)
  await page.getByRole("button", { name: "បង្កើតគណនី" }).click()
  await expect(page).toHaveURL(/\/km\/verify\?email=/)
  await ctx.close()

  // The API's audit row has the player's IP (from the BFF's signed header), not the BFF server's.
  const [row] = await db<{ ip: string }>(
    `SELECT host(ip_address) AS ip FROM audit_logs WHERE operation = 'REGISTER' AND new_value->>'email' = $1`,
    [other],
  )
  expect(row?.ip).toBe("203.0.113.9")

  // A client that forges the header without the secret is ignored (the API falls back to its own view).
  const r = await fetch(`${API}/mobile/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-damra-client-ip": "198.51.100.1", "x-damra-signature": "t=1,v1=00" },
    body: JSON.stringify({ name: "Forger", email: `forge-${other}`, password, confirmed_password: password }),
  })
  expect(r.status).toBe(201)
  const [forged] = await db<{ ip: string }>(
    `SELECT host(ip_address) AS ip FROM audit_logs WHERE operation = 'REGISTER' AND new_value->>'email' = $1`,
    [`forge-${other}`],
  )
  expect(forged?.ip).not.toBe("198.51.100.1")
})

test("PWA plumbing: manifest, icons, service worker headers, offline page", async ({ request, page }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json()
  expect(manifest).toMatchObject({ name: "Damra", display: "standalone", start_url: "/welcome" })
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(["192x192", "512x512", "512x512"])

  const icon = await request.get("/icons/512")
  expect(icon.headers()["content-type"]).toBe("image/png")

  const sw = await request.get("/sw.js")
  expect(sw.headers()["cache-control"]).toContain("no-cache")

  await page.goto("/en/offline")
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible()
})
