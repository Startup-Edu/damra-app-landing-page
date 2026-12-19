import { expect, type Locator, type Page } from "@playwright/test"

// Cache Components keeps recently visited pages mounted but hidden (<Activity>): only look at visible ones.
export const visible = (locator: Locator) => locator.filter({ visible: true })
export const field = (page: Page, label: string, exact = false) => visible(page.getByLabel(label, { exact }))

export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/en/sign-in")
  await field(page, "Email").fill(email)
  await field(page, "Password").fill(password)
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
  await expect(page).toHaveURL(/\/en$/)
}

async function currentQuestion(page: Page): Promise<string> {
  const text = visible(page.locator(".body-lg")).first()
  await expect(text).toBeVisible()
  return text.innerText()
}

/** Fills in the right answer to the seeded question on screen, using its text to pick a type. */
export async function fillRightAnswer(page: Page) {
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
}
