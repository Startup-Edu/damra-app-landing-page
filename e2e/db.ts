/* Test-only database access to the THROWAWAY e2e database (damra_ci_check), via the API repo's drivers. */
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath } from "node:url"

const API_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../damra-app-api")
const req = createRequire(path.join(API_DIR, "package.json"))
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- pg is loaded from the API repo, untyped here
const { Client } = req("pg") as { Client: new (cfg: object) => any }
const bcrypt = req("bcrypt") as { hash(s: string, rounds: number): Promise<string> }
req("dotenv").config({ path: path.join(API_DIR, ".env"), quiet: true })

export const E2E_DB = "damra_ci_check"

export async function db<T = Record<string, unknown>>(sql: string, params: unknown[] = [], database = E2E_DB): Promise<T[]> {
  if (database !== E2E_DB && database !== "postgres") throw new Error(`refusing to touch ${database}`)
  const c = new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database,
  })
  await c.connect()
  try {
    return (await c.query(sql, params)).rows as T[]
  } finally {
    await c.end()
  }
}

/** Replaces the emailed OTP (we can't read mail) with a known code. */
export async function setOtp(email: string, code: string) {
  await db(`UPDATE users SET email_otp_hash = $2, email_otp_expires_at = now() + interval '10 minutes', email_otp_attempts = 0 WHERE email = $1`, [
    email,
    await bcrypt.hash(code, 4),
  ])
}

export async function setPassword(email: string, password: string) {
  await db("UPDATE users SET password = $2 WHERE email = $1", [email, await bcrypt.hash(password, 4)])
}

export { API_DIR }
