import { expect, test } from "@playwright/test"

test("manifest, service worker and security headers are hardened", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json()
  expect(manifest).toMatchObject({
    name: "Damra",
    display: "standalone",
    start_url: "/welcome",
    prefer_related_applications: false,
  })
  expect(manifest.display_override).toEqual(["standalone", "minimal-ui"])
  expect(manifest.shortcuts.map((shortcut: { url: string }) => shortcut.url)).toEqual(["/learn", "/leaderboard", "/wallet"])

  const sw = await (await request.get("/sw.js")).text()
  expect(sw).toContain('const VERSION = "v3"')
  expect(sw).toContain("SKIP_WAITING")
  expect(sw).toContain("Promise.allSettled")

  const page = await request.get("/en/welcome")
  expect(page.headers()["x-content-type-options"]).toBe("nosniff")
  expect(page.headers()["x-frame-options"]).toBe("DENY")
  expect(page.headers()["permissions-policy"]).toContain("camera=()")
  expect(page.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin")
})

test("the precached offline page serves when the network is gone", async ({ page, context }) => {
  test.setTimeout(90_000)
  await page.goto("/en/welcome")
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)

  await context.setOffline(true)
  await page.goto("/en/leaderboard")
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible()
  await context.setOffline(false)
})

test("the install prompt shows its close button without hovering, in both themes", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    await page.addInitScript((value) => localStorage.setItem("dp_theme", value), theme)
    await page.goto("/en/welcome")
    const close = page.getByRole("button", { name: "Not now" })
    // Chrome decides when to send this event; send it until the page listens.
    await expect(async () => {
      await page.evaluate(() => window.dispatchEvent(new Event("beforeinstallprompt")))
      await expect(close).toBeVisible({ timeout: 500 })
    }).toPass()
    const colour = (el: Element) => getComputedStyle(el).color
    expect(await close.evaluate(colour)).toBe(await page.getByText("Install Damra").evaluate(colour))
    await close.click()
    await expect(close).toHaveCount(0)
    await page.evaluate(() => localStorage.removeItem("dp_install_dismissed_at"))
  }
})
