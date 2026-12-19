import { expect, test, type Locator, type Page } from "@playwright/test"

const EMAIL = "user@example.com"
const PASSWORD = "Password@123"

const visible = (locator: Locator) => locator.filter({ visible: true })
const field = (page: Page, label: string, exact = false) => visible(page.getByLabel(label, { exact }))

async function login(page: Page) {
  await page.goto("/en/sign-in")
  await field(page, "Email").fill(EMAIL)
  await field(page, "Password").fill(PASSWORD)
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL(/\/en$/)
  await expect(visible(page.getByText("Hello, Mobile Test Player"))).toBeVisible()
}

async function openMathRoadmap(page: Page): Promise<void> {
  await page.goto("/en/learn")
  await visible(page.getByRole("link", { name: /Mathematics/ })).click()
  await expect(page).toHaveURL(/\/en\/learn\/[0-9A-Z]{26}$/)
  await expect(visible(page.getByText("Level 1: Introduction to Algebra", { exact: true }))).toBeVisible()
}

async function currentQuestion(page: Page): Promise<string> {
  const text = visible(page.locator(".body-lg")).first()
  await expect(text).toBeVisible()
  return text.innerText()
}

/** Answers the question on screen correctly, using its text to pick a type. */
async function answerCurrent(page: Page) {
  const text = await currentQuestion(page)
  if (text.includes("2x + 4")) {
    await field(page, "3", true).check()
  } else if (text.includes("square root")) {
    await field(page, "True", true).check()
  } else if (text.includes("prime")) {
    await field(page, "2", true).check()
    await field(page, "3", true).check()
    await field(page, "5", true).check()
  } else if (text.includes("5 *")) {
    await field(page, "Fill in the blanks 1").fill("5")
  } else if (text.includes("ascending")) {
    // Served mixed and never already in order, so sort it like a player would.
    const rows = visible(page.locator(".min-h-12"))
    const numbers = async () => (await rows.locator(".flex-1").allInnerTexts()).map(Number)
    expect(await numbers()).not.toEqual([2, 5, 8, 12])
    for (const [to, value] of [2, 5, 8, 12].entries()) {
      for (let at = (await numbers()).indexOf(value); at > to; at -= 1) {
        await rows.nth(at).getByRole("button", { name: "Move up" }).click()
      }
    }
  } else if (text.includes("Match the formula")) {
    await field(page, "Area of Circle").selectOption("r1")
    await field(page, "Perimeter of Rectangle").selectOption("r2")
  } else {
    throw new Error(`Unhandled e2e question: ${text}`)
  }
  await visible(page.getByRole("button", { name: "Submit answer" })).click()
  const feedback = visible(page.locator(".ds-alert")).filter({ hasText: /Correct|Not quite/ }).first()
  await expect(feedback).toBeVisible()
  await expect(feedback).toContainText("Correct")
  await visible(page.getByRole("button", { name: /Next question|See results/ })).click()
}

async function finishQuiz(page: Page, count: number) {
  for (let i = 0; i < count; i += 1) await answerCurrent(page)
  await expect(visible(page.getByText("Quiz complete"))).toBeVisible()
  await expect(visible(page.getByText("Review answers"))).toBeVisible()
}

test.describe.configure({ mode: "serial" })

test("home dashboard, learn, leaderboard and profile are populated", async ({ page }) => {
  await login(page)
  await expect(visible(page.getByText("Coins")).first()).toBeVisible()
  await expect(visible(page.getByText("Rank")).first()).toBeVisible()
  await expect(visible(page.getByText("Quiz collections"))).toBeVisible()

  await openMathRoadmap(page)
  await expect(visible(page.getByText("Algebra Starter Pack")).first()).toBeVisible()
  await expect(visible(page.getByText("Linear Equations Master Pack")).first()).toBeVisible()

  await page.goto("/en/leaderboard")
  await expect(visible(page.getByText("Your rank"))).toBeVisible()
  await expect(visible(page.getByText("Mobile Test Player")).first()).toBeVisible()

  await page.goto("/en/me")
  await expect(visible(page.getByText("Your stats"))).toBeVisible()
  await visible(page.getByText("Signed-in devices")).click()
  await expect(page).toHaveURL(/\/en\/me\/devices$/)
  await expect(visible(page.getByText("This device"))).toBeVisible()
})

test("a solo quiz accepts all starter question types and shows the review", async ({ page }) => {
  await login(page)
  await openMathRoadmap(page)
  await visible(page.getByRole("button", { name: "Start", exact: true })).first().click()
  await expect(page).toHaveURL(/\/en\/play\/session$/)
  await finishQuiz(page, 5)
  await expect(visible(page.getByText("Your answer:")).first()).toBeVisible()
})

test("coins unlock the pro package and the matching question grades", async ({ page }) => {
  await login(page)
  await openMathRoadmap(page)

  const proRow = visible(page.locator("div.rounded-md").filter({ hasText: "Linear Equations Master Pack" })).first()
  await proRow.getByRole("button", { name: /Unlock for 50 coins/ }).click()
  await expect(page).toHaveURL(/\/en\/learn\/[0-9A-Z]{26}\?flash=package-unlocked/)
  await expect(visible(page.getByText("Package unlocked."))).toBeVisible()
  const categoryUrl = new URL(page.url()).pathname

  // The pro package draws 5 of 6 questions, so retry draws until MATCHING appears.
  let sawMatching = false
  for (let attempt = 0; attempt < 6 && !sawMatching; attempt += 1) {
    if (attempt > 0) {
      await page.goto(categoryUrl)
      const row = visible(page.locator("div.rounded-md").filter({ hasText: "Linear Equations Master Pack" })).first()
      await row.getByRole("button", { name: "Start", exact: true }).click()
      await expect(page).toHaveURL(/\/en\/play\/session$/)
    } else {
      const unlockedRow = visible(page.locator("div.rounded-md").filter({ hasText: "Linear Equations Master Pack" })).first()
      await unlockedRow.getByRole("button", { name: "Start", exact: true }).click()
      await expect(page).toHaveURL(/\/en\/play\/session$/)
    }
    await finishQuiz(page, 5)
    sawMatching = (await visible(page.getByText("Match the formula")).count()) > 0
  }
  expect(sawMatching).toBe(true)
})

test("the daily reward can be claimed and is then marked claimed", async ({ page }) => {
  await login(page)
  await page.goto("/en/wallet")
  await visible(page.getByRole("button", { name: "Claim reward" })).click()
  await expect(page).toHaveURL(/\/en\/wallet\?flash=reward-claimed&amount=\d+/)
  await expect(visible(page.getByText(/You claimed \d+ coins\./))).toBeVisible()
  await page.reload()
  await expect(visible(page.getByText("Claimed", { exact: true }))).toBeVisible()
})
