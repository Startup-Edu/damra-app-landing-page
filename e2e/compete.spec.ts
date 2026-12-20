import { readFile } from "node:fs/promises"
import { expect, test, type Browser, type Page } from "@playwright/test"
import { db, setPassword } from "./db"
import { field, fillRightAnswer, signIn, visible } from "./play"
import { MAIL_FILE } from "../playwright.config"

const API = "http://localhost:3100/api"
const PASSWORD = "Player@12345"
const run = Date.now()

const button = (page: Page, name: string | RegExp) => visible(page.getByRole("button", { name }))
const text = (page: Page, value: string | RegExp) => visible(page.getByText(value))
const submit = (page: Page) => button(page, "Submit answer").click()

/** A verified player, signed in on a phone of their own. */
async function player(browser: Browser, name: string): Promise<Page> {
  const email = `${name.toLowerCase()}-${run}@example.test`
  await db(`INSERT INTO users (id, email, name, password, is_verified) VALUES (gen_ulid(), $1, $2, '-', true) ON CONFLICT (email) DO NOTHING`, [email, name])
  await setPassword(email, PASSWORD)
  await db(
    `INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u, roles r WHERE u.email = $1 AND r.name = 'USER' ON CONFLICT DO NOTHING`,
    [email],
  )
  const page = await (await browser.newContext()).newPage()
  await signIn(page, email, PASSWORD)
  return page
}

async function openRoom(host: Page): Promise<string> {
  await host.goto("/en/battles/new")
  await field(host, "Subject").selectOption({ label: "Mathematics" })
  await button(host, "Open the room").click()
  await expect(host).toHaveURL(/\/en\/battles\/[0-9A-Z]{26}$/)
  await expect(text(host, "Players 1/2")).toBeVisible()
  return (await visible(host.locator("p.font-mono")).innerText()).trim()
}

/** The friend opens the shared link; a full room starts by itself on both phones. */
async function joinRoom(friend: Page, code: string) {
  await friend.goto(`/battles/join?code=${code}`)
  await expect(field(friend, "Battle code")).toHaveValue(code)
  await button(friend, "Join battle").click()
  await expect(friend).toHaveURL(/\/battles\/[0-9A-Z]{26}/)
}

async function giveUp(page: Page) {
  await button(page, "Give up").click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Give up" }).click()
}

test("two friends play a battle to the end, then one quits, then they draw", async ({ browser }) => {
  test.setTimeout(150_000)
  const dara = await player(browser, "Dara")
  const sophea = await player(browser, "Sophea")

  await test.step("the better player wins and earns coins", async () => {
    await joinRoom(sophea, await openRoom(dara))
    // Dara's phone notices by itself, and shows who they play against.
    await expect(text(dara, "Question 1 of 5")).toBeVisible()
    await expect(text(dara, "Sophea")).toBeVisible()
    for (let i = 1; i <= 5; i += 1) {
      await fillRightAnswer(dara)
      await submit(dara)
      await expect(text(dara, `Question ${i}: correct`)).toBeVisible()
    }
    await expect(text(dara, "You've finished")).toBeVisible()
    await expect(text(sophea, "5/5")).toBeVisible() // live standings
    await giveUp(sophea)
    await expect(text(sophea, "Dara won")).toBeVisible()
    await expect(text(dara, "You won!")).toBeVisible()
    await expect(text(dara, "You earned 30 coins.")).toBeVisible()
  })

  await test.step("quitting doesn't hold up the other player", async () => {
    await joinRoom(dara, await openRoom(sophea))
    await expect(text(sophea, "Question 1 of 5")).toBeVisible()
    await giveUp(dara)
    await expect(text(dara, "You've finished")).toBeVisible()
    for (let i = 1; i <= 5; i += 1) {
      await fillRightAnswer(sophea)
      await submit(sophea)
      if (i < 5) await expect(text(sophea, `Question ${i}: correct`)).toBeVisible()
    }
    await expect(text(sophea, "You won!")).toBeVisible()
    await expect(text(dara, "Sophea won")).toBeVisible()
  })

  await test.step("no points on either side is a draw without a prize", async () => {
    await button(sophea, "Play again").click()
    await expect(text(sophea, "Players 1/2")).toBeVisible()
    await joinRoom(dara, (await visible(sophea.locator("p.font-mono")).innerText()).trim())
    await expect(text(sophea, "Question 1 of 5")).toBeVisible()
    await giveUp(dara)
    await giveUp(sophea)
    await expect(text(sophea, "It's a draw")).toBeVisible()
    await expect(text(dara, "It's a draw")).toBeVisible()
  })

  await dara.goto("/en/me/history?type=battle")
  for (const outcome of ["Won", "Lost", "Draw"]) await expect(visible(dara.getByText(outcome, { exact: true }))).toBeVisible()
  await dara.goto("/en/wallet")
  await expect(text(dara, /Battle win/i).first()).toBeVisible()
})

test("the host closing a room tells the waiting friend", async ({ browser }) => {
  const host = await player(browser, "Dara")
  const friend = await player(browser, "Sophea")
  await host.goto("/en/battles/new")
  await field(host, "Subject").selectOption({ label: "Mathematics" })
  await field(host, "Number of players").selectOption("3")
  await button(host, "Open the room").click()
  await expect(text(host, "Players 1/3")).toBeVisible()
  await joinRoom(friend, (await visible(host.locator("p.font-mono")).innerText()).trim())
  await expect(text(host, "Players 2/3")).toBeVisible()
  await expect(button(host, "Start now")).toBeEnabled()
  await button(host, "Close the room").click()
  await expect(host).toHaveURL(/\/en\/compete/)
  await expect(text(friend, "This battle was closed")).toBeVisible()
})

test("an exam with chosen questions, from the teacher's code to the published result", async ({ browser, playwright }) => {
  test.setTimeout(120_000)
  const admin = await playwright.request.newContext()
  expect((await admin.post(`${API}/auth/login`, { data: { email: "admin@example.com", password: "Password@123" } })).ok()).toBe(true)
  const chosen = await db<{ id: string }>(
    `SELECT id FROM questions WHERE question_type IN ('MCQ', 'TRUE_FALSE') AND (question_text_en LIKE '%2x + 4%' OR question_text_en LIKE '%square root%') ORDER BY question_type DESC`,
  )
  expect(chosen).toHaveLength(2)
  const title = `Monthly maths ${run}`
  const created = await admin.post(`${API}/admin/exams`, {
    data: { title, start_time: new Date(Date.now() + 25_000).toISOString(), time_limit_minutes: 5, question_ids: chosen.map((q) => q.id) },
  })
  expect(created.status(), await created.text()).toBe(201)
  const [exam] = await db<{ id: string; exam_code: string }>(`SELECT id, exam_code FROM exams WHERE title = $1`, [title])

  const student = await player(browser, "Bopha")
  await student.goto("/en/exams/join")
  await field(student, "Exam code").fill("ZZZZZZ")
  await field(student, "Your real name").fill("Chan Bopha")
  await button(student, "Join exam").click()
  await expect(text(student, "No exam has that code")).toBeVisible()
  await field(student, "Exam code").fill(exam.exam_code.toLowerCase())
  await field(student, "Your real name").fill("Chan Bopha")
  await button(student, "Join exam").click()
  await expect(student).toHaveURL(new RegExp(`/en/exams/${exam.id}`))
  await expect(text(student, "Starts in")).toBeVisible()

  // The start button appears by itself when the exam begins.
  const start = visible(student.getByRole("link", { name: "Start the exam" }))
  await expect(start).toBeVisible({ timeout: 45_000 })
  await start.click()
  await expect(text(student, "Question 1 of 2")).toBeVisible()
  await fillRightAnswer(student)
  await submit(student)
  await expect(text(student, "Answer 1 saved")).toBeVisible()
  await expect(text(student, /Correct|Not quite/)).toHaveCount(0)

  // The phone dies: the same question comes back.
  await student.reload()
  await expect(text(student, "Question 2 of 2")).toBeVisible()
  await visible(student.getByRole("radio")).last().check()
  await submit(student)
  await expect(text(student, "Your answers are in")).toBeVisible()

  // Nothing about the result until the teacher publishes it.
  await student.goto(`/en/exams/${exam.id}/review`)
  await expect(student).toHaveURL(new RegExp(`/en/exams/${exam.id}$`))
  await expect(text(student, "Your result")).toHaveCount(0)
  await student.goto("/en/me/history?type=exam")
  await expect(text(student, "Results not published yet")).toBeVisible()

  expect((await admin.patch(`${API}/admin/exams/${exam.id}`, { data: { status: "COMPLETED" } })).ok()).toBe(true)
  expect((await admin.post(`${API}/admin/exams/${exam.id}/publish-results`)).ok()).toBe(true)
  await student.goto(`/en/exams/${exam.id}`)
  await expect(text(student, "Your result")).toBeVisible()
  await visible(student.getByRole("link", { name: "Review your answers" })).click()
  await expect(text(student, "1 of 1")).toBeVisible()
  await expect(text(student, "Your answer:").first()).toBeVisible()
  const results = await (await admin.get(`${API}/admin/exams/${exam.id}/results`)).text()
  expect(results).toContain("Chan Bopha")
  await admin.dispose()
})

test("a player changes name and photo, resets the password by email and deletes the account", async ({ browser }) => {
  const page = await player(browser, "Vuthy")
  const email = `vuthy-${run}@example.test`
  await page.goto("/en/me/edit")
  await field(page, "Name", true).fill("Vuthy Keo")
  await button(page, "Save name").click()
  await expect(text(page, "Your name was changed.")).toBeVisible()
  await field(page, "Choose a photo").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: await page.screenshot() })
  await button(page, "Change photo").click()
  await expect(text(page, "Your photo was updated.")).toBeVisible()
  const photo = visible(page.locator("main img")).first()
  await expect(photo).toBeVisible()
  expect(await photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)

  // Another phone, with the password forgotten.
  const other = await (await browser.newContext()).newPage()
  await other.goto("/en/sign-in")
  await visible(other.getByRole("link", { name: "Forgot your password?" })).click()
  // The sign-in page has an Email field too, and stays mounted for a moment.
  await expect(button(other, "Send the link")).toBeVisible()
  await field(other, "Email").fill(email)
  await button(other, "Send the link").click()
  await expect(text(other, "a link is on its way")).toBeVisible()
  await expect.poll(async () => JSON.parse(await readFile(MAIL_FILE, "utf8")).to).toBe(email)
  const link = /http:\S+/.exec(JSON.parse(await readFile(MAIL_FILE, "utf8")).text)![0]
  expect(link).toContain("http://localhost:3102/en/reset-password?token=")
  await other.goto(link)
  const changed = "Changed@12345"
  await field(other, "New password").fill(changed)
  await field(other, "Confirm password").fill(changed)
  await button(other, "Save new password").click()
  await expect(text(other, "Your password was changed.")).toBeVisible()
  expect(JSON.parse(await readFile(MAIL_FILE, "utf8")).text).toContain("http://localhost:3102/en/forgot-password")
  await signIn(other, email, changed)

  // The first phone was signed out by the reset.
  await page.goto("/en/me")
  await expect(page).toHaveURL(/\/en\/(sign-in|welcome)/)

  await other.goto("/en/me/edit")
  // Keyboard only: focus stays in the dialog and comes back when it closes.
  const opener = button(other, "Delete my account")
  await opener.press("Enter")
  for (let i = 0; i < 6; i += 1) await other.keyboard.press("Tab")
  expect(await other.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog"))).toBe(true)
  await other.keyboard.press("Escape")
  await expect(opener).toBeFocused()
  await button(other, "Delete my account").click()
  const dialog = other.getByRole("alertdialog")
  await dialog.getByLabel("Password").fill("wrong")
  await dialog.getByRole("button", { name: "Delete my account" }).click()
  await expect(dialog.locator(".ds-alert")).toBeVisible()
  await dialog.getByLabel("Password").fill(changed)
  await dialog.getByRole("button", { name: "Delete my account" }).click()
  await expect(text(other, "Your account was deleted.")).toBeVisible()
  expect(await db(`SELECT 1 FROM users WHERE email = $1 OR name = 'Vuthy Keo'`, [email])).toHaveLength(0)
})

/** Opens a tab from the menu and waits until it's there: the page before it can have links with the same names. */
async function tab(page: Page, name: "Home" | "Learn" | "Compete" | "Me") {
  await visible(page.getByRole("link", { name, exact: true })).first().click()
  await expect(page).toHaveURL(name === "Home" ? /\/en$/ : new RegExp(`/en/${name.toLowerCase()}$`))
  await expect(visible(page.getByRole("heading", { level: 1 }))).toHaveText(name === "Home" ? /Damra|Home/ : name)
}

test("tabs are kept for a moment, but never an old balance, an old battle or another student's data", async ({ browser }) => {
  const page = await player(browser, "Kosal")
  await player(browser, "Maly") // only creates the account
  const coins = visible(page.locator('a[href="/en/wallet"]'))
  await expect(coins).toContainText("0")

  await test.step("coming back to a tab doesn't ask the server again", async () => {
    // Only pages opened from inside the app are kept, not the one shown after signing in.
    for (const [name, shown] of [["Learn", "Pick a subject"], ["Home", "Hello, Kosal"], ["Learn", "Pick a subject"]] as const) {
      await tab(page, name)
      await expect(text(page, shown)).toBeVisible()
    }
    await db(`UPDATE users SET name = 'Renamed' WHERE email = $1`, [`kosal-${run}@example.test`])
    await tab(page, "Home")
    await expect(text(page, "Hello, Kosal")).toBeVisible()
    await db(`UPDATE users SET name = 'Kosal' WHERE email = $1`, [`kosal-${run}@example.test`])
  })

  await test.step("a claimed reward shows on Home at once", async () => {
    await coins.click()
    await button(page, "Claim reward").click()
    await expect(button(page, "Claim reward")).toHaveCount(0)
    await tab(page, "Home")
    await expect(coins).toContainText("10")
  })

  await test.step("a new battle shows on Compete at once, and is gone once closed", async () => {
    await tab(page, "Compete")
    await expect(text(page, "Your open battles")).toHaveCount(0)
    await visible(page.getByRole("link", { name: "Create a battle" })).click()
    await field(page, "Subject").selectOption({ label: "Mathematics" })
    await button(page, "Open the room").click()
    await expect(text(page, "Players 1/2")).toBeVisible()
    await tab(page, "Compete")
    await expect(text(page, "Your open battles")).toBeVisible()

    await visible(page.getByRole("link", { name: "Open", exact: true })).click()
    await page.context().setOffline(true)
    await expect(text(page, "Connection lost. Trying again.")).toBeVisible()
    await page.context().setOffline(false)
    await expect(text(page, "Connection lost. Trying again.")).toHaveCount(0)
    await button(page, "Close the room").click()
    await expect(page).toHaveURL(/\/en\/compete/)
    await expect(text(page, "Your open battles")).toHaveCount(0)
  })

  await test.step("a quiz continues at the right question", async () => {
    await tab(page, "Learn")
    await visible(page.getByRole("link", { name: /Mathematics/ })).click()
    await visible(page.getByRole("button", { name: "Start", exact: true })).first().click()
    await expect(text(page, "Question 1 of 5")).toBeVisible()
    await fillRightAnswer(page)
    await submit(page)
    await button(page, "Next question").click()
    await expect(text(page, "Question 2 of 5")).toBeVisible()
    await tab(page, "Home")
    await visible(page.getByRole("link", { name: "Resume" })).click()
    await expect(text(page, "Question 2 of 5")).toBeVisible()
  })

  await test.step("the next student on this phone sees only their own data", async () => {
    await tab(page, "Me")
    await expect(text(page, `kosal-${run}@example.test`)).toBeVisible()
    await button(page, "Sign out").click()
    await visible(page.getByRole("link", { name: "I already have an account" })).click()
    await field(page, "Email").fill(`maly-${run}@example.test`)
    await field(page, "Password").fill(PASSWORD)
    await button(page, "Sign in").click()
    await expect(text(page, "Hello, Maly")).toBeVisible()
    await expect(coins).toContainText("0")
    await expect(visible(page.getByRole("link", { name: "Resume" }))).toHaveCount(0)
    await tab(page, "Me")
    await expect(text(page, `maly-${run}@example.test`)).toBeVisible()
    await expect(text(page, "Kosal")).toHaveCount(0)
  })
})
