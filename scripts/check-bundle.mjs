// Fails the build when a key screen's first-load JavaScript (gzip) exceeds the budget.
// Reads the prerendered HTML shells after `next build`.
import { readFileSync, existsSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { join } from "node:path"

// Next.js 16 + React 19 alone are ~170 KB gzip (react-dom 70, router ~85); this budget
// catches growth in OUR code. First paint does not wait for JS: shells are prerendered HTML.
const BUDGET_KB = Number(process.env.JS_BUDGET_KB ?? 200)
/** Live screens carry TanStack Query (about 10 KB). */
const LIVE_PAGES = { "km/battles/[battleId]": 210, "km/exams/[examId]": 210 }
const PAGES = [
  "km/landing",
  "km/welcome",
  "km",
  "km/sign-in",
  "km/me",
  "km/learn",
  "km/leaderboard",
  "km/wallet",
  "km/me/devices",
  "km/play/session",
  "km/compete",
  "km/battles/new",
  "km/battles/join",
  "km/battles/[battleId]",
  "km/exams",
  "km/exams/join",
  "km/exams/[examId]",
  "km/exams/[examId]/take",
  "km/exams/[examId]/review",
  "km/me/edit",
  "km/me/history",
  "km/me/student-id",
  "km/reset-password",
  "km/contests",
  "km/contests/[contestId]",
  "km/contests/[contestId]/play",
]
const root = ".next"

let failed = false
for (const page of PAGES) {
  const htmlPath = join(root, "server", "app", `${page}.html`)
  if (!existsSync(htmlPath)) {
    console.error(`✗ ${page}: no prerendered HTML at ${htmlPath} (run next build first)`)
    failed = true
    continue
  }
  const html = readFileSync(htmlPath, "utf8")
  const srcs = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map((m) => m[1]))]
  let total = 0
  for (const src of srcs) {
    const file = join(root, src.replace(/^\/_next\//, ""))
    if (existsSync(file)) total += gzipSync(readFileSync(file)).length
  }
  const kb = total / 1024
  const budget = LIVE_PAGES[page] ?? BUDGET_KB
  const ok = kb <= budget
  if (!ok) failed = true
  console.log(`${ok ? "✓" : "✗"} /${page}: ${kb.toFixed(1)} KB gzip JS in ${srcs.length} files (budget ${budget} KB)`)
}
process.exit(failed ? 1 : 0)
