// Recreates the THROWAWAY e2e database (damra_ci_check only), migrates it and adds the player role.
import { createRequire } from "node:module"
import { execSync } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const API_DIR = path.resolve(here, "../../damra-app-api")
const req = createRequire(path.join(API_DIR, "package.json"))
const { Client } = req("pg")
req("dotenv").config({ path: path.join(API_DIR, ".env"), quiet: true })
const DB = "damra_ci_check"

const conn = (database) =>
  new Client({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 5432, user: process.env.DB_USER, password: process.env.DB_PASS, database })

const admin = conn("postgres")
await admin.connect()
await admin.query(`DROP DATABASE IF EXISTS ${DB}`)
await admin.query(`CREATE DATABASE ${DB}`)
await admin.end()

execSync("npm run migration:run", { cwd: API_DIR, stdio: "ignore", env: { ...process.env, DB_NAME: DB, SYNC_DB: "false" } })

// Seed the catalogue + mobile test player (user@example.com) into the throwaway DB.
// The seeder is idempotent and reads the DB_NAME from this env.
execSync("npm run seed", {
  cwd: API_DIR,
  stdio: "ignore",
  env: { ...process.env, DB_NAME: DB, SYNC_DB: "false", DEFAULT_ADMIN_PASSWORD: "Password@123" },
})

const c = conn(DB)
await c.connect()
await c.query(`INSERT INTO roles (id, name, is_active) VALUES (gen_ulid(), 'USER', true) ON CONFLICT (name) DO NOTHING`)
const categoryResult = await c.query(`SELECT COUNT(*)::int AS count FROM categories`)
const playerResult = await c.query(`SELECT COUNT(*)::int AS count FROM users WHERE email = 'user@example.com'`)
const categories = categoryResult.rows[0]
const players = playerResult.rows[0]
if (categories.count < 1 || players.count < 1) {
  throw new Error(`seed incomplete: ${categories.count} categories, ${players.count} mobile player`)
}
await c.end()
console.log(`e2e database ${DB} ready (${categories.count} categories, mobile player seeded)`)
