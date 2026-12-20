import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig, devices } from "@playwright/test"

/**
 * End-to-end: the real API (on the throwaway damra_ci_check DB, port 3100) and
 * the production build of the PWA (port 3102, so `npm run dev` can stay open). Run with `npm run e2e`, which
 * recreates the database first.
 */
const HERE = path.dirname(fileURLToPath(import.meta.url))
const API_DIR = path.resolve(HERE, "../damra-app-api")
const SECRET = "e2e-shared-secret-that-is-long-enough-0123456789"

/** The last email the API would have sent (see e2e/no-email.cjs). */
export const MAIL_FILE = path.join(os.tmpdir(), "damra-e2e-mail.json")

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3102",
    locale: "km-KH",
    trace: "retain-on-failure",
  },
  projects: [{ name: "pixel-7", use: { ...devices["Pixel 7"] } }],
  webServer: [
    {
      // The preload swaps email for a no-send transport (tests must never email anyone).
      command: `node -r ts-node/register/transpile-only -r "${path.join(HERE, "e2e", "no-email.cjs")}" src/index.ts`,
      cwd: API_DIR,
      url: "http://localhost:3100/api/health",
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        PORT: "3100",
        DB_NAME: "damra_ci_check",
        SYNC_DB: "false",
        RATE_LIMIT_ENABLED: "false",
        RATE_LIMIT_AUTH_ENABLED: "false",
        BFF_SHARED_SECRET: SECRET,
        // Made-up: the API refuses placeholder mail settings before it reaches the no-send transport.
        SMTP_USER: "e2e@example.test",
        SMTP_PASS: "e2e-not-a-real-password",
        E2E_MAIL_FILE: MAIL_FILE,
        // Photos go to the local disk, never to the real bucket.
        STORAGE_DRIVER: "local",
        API_URL: "http://localhost:3100",
        PLAY_URL: "http://localhost:3102",
      },
    },
    {
      command: "npx next start --port 3102",
      url: "http://localhost:3102/manifest.webmanifest",
      reuseExistingServer: false,
      timeout: 120_000,
      env: { DAMRA_API_URL: "http://localhost:3100/api", BFF_SHARED_SECRET: SECRET },
    },
  ],
})
