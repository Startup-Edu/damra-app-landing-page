# Damra Play: landing page + student app

The public landing page and the player-facing PWA for Damra, in one project. The app consumes the same mobile API as the native
apps (`damra-app-api`, `/api/mobile/*`), adds an HttpOnly-cookie BFF, and ships
the core player loop: Home → Learn/roadmap → solo quiz → results, plus contests,
Leaderboard, Wallet and Me.

## Screens

| Route | What it does |
|---|---|
| `/[lang]`, signed out | Landing page (`src/features/landing`). `proxy.ts` shows `/[lang]/landing` without changing the address. It never calls the API |
| `/[lang]`, signed in | Home: greeting, coins/XP/rank, resume quiz, continue-learning card, status-aware featured contest, quiz collections |
| `/[lang]/learn` | Root subjects with subcategory/level counts |
| `/[lang]/learn/[categoryId]` | Subcategory progress, or the ordered roadmap with Start/Unlock actions |
| `/[lang]/play/session` | The solo quiz (all six question types, countdown, feedback, review) |
| `/[lang]/contests` | Live/Upcoming/Ended contest tabs with status-aware actions |
| `/[lang]/contests/[contestId]` | Contest detail, join, attempt/result CTA and leaderboard |
| `/[lang]/contests/[contestId]/play` | Timed contest attempt (resumes in-progress, serves the next question) |
| `/[lang]/leaderboard` | Global ranking, your exact rank, pagination |
| `/[lang]/wallet` | Balance, daily streak reward (claim), recent ledger, coin store (read-only) |
| `/[lang]/me` | Profile, stats, avatar upload, language/theme, sign out |
| `/[lang]/me/devices` | Signed-in devices; revoke one or all others |
| `/[lang]/offline` | Precached offline fallback |

Locales are URL segments: `/km/...` (default) and `/en/...`.

## Architecture

- **Server Components by default.** Player data is fetched on the server inside
  `<Suspense>` boundaries, so the per-locale shell is prerendered (Partial
  Prerendering) and data streams in.
- **Server Actions for writes** (start quiz, unlock, answer, contest join/answer,
  claim, avatar, revoke devices). They redirect with short `?flash=` / `?error=`
  codes; the destination page renders a localized `Alert`. Answer actions return
  inline results so a flaky request never unmounts the attempt.
- **Three client islands:** `src/features/landing/TryQuiz.tsx` is the landing page's demo quiz, `src/features/play/QuizPlayer.tsx` owns the solo quiz
  state/review, and `src/features/contests/ContestPlayer.tsx` owns a timed contest
  attempt. Every other screen ships zero feature JavaScript.
- **Tokens never reach browser JS.** `proxy.ts` refreshes the access token;
  `src/server/api.ts` reads HttpOnly cookies and calls the API server-side.
  `src/server/mobile.ts` is `server-only` and holds every typed endpoint.
- **Errors:** actions call `unstable_rethrow()` before mapping only `ApiError`,
  so a 401 redirect or framework error is never swallowed.
- **Dates:** mobile responses camelCase keys and format calendar dates as
  `DD-MM-YYYY`; session timestamps are ISO. `src/lib/display.ts` handles both.

### Layout of the code

```
src/
  app/[lang]/(app)/…        signed-in screens + actions
  app/[lang]/(site)/…       landing page
  app/[lang]/(auth)/…       welcome/sign-in/sign-up/verify + auth actions
  components/               shell, nav, server-safe UI helpers
  ds/                       Damra design system (tokens, CSS, components)
  features/landing/         landing page sections + demo questions
  features/play/            shared play types, answer builders, QuizPlayer
  features/contests/        contest lifecycle/action helpers, cards, ContestPlayer
  i18n/                     km (shape) + en dictionaries
  lib/                      display, flash, action utils, cookies, IP signing
  server/                   server-only API clients (api.ts, mobile.ts, player.ts)
proxy.ts                    auth guard + token refresh
public/sw.js                service worker (v2)
```

## Running

Requirements: Node 22+, the API running (default `http://localhost:3000/api`),
and PostgreSQL for the API.

```bash
npm install
npm run dev          # http://localhost:3002
```

Environment (`.env.local`):

| Variable | Purpose |
|---|---|
| `DAMRA_API_URL` | API base URL, e.g. `http://localhost:3000/api`. Required on Vercel: `https://api.damra.org/api` |
| `BFF_SHARED_SECRET` | Signs the forwarded player IP to the API; the same value must be set there. Without it, all players share one sign-up and sign-in limit |
| `NEXT_PUBLIC_*` | None required — no tokens or secrets are exposed |

The seeded API player is `user@example.com` / `Password@123`.

## Mobile API contracts used

All requests are server-side with `Authorization: Bearer <access token>` and a
signed player-IP header when configured.

| Method | Path | Body / query | Notes |
|---|---|---|---|
| POST | `/mobile/auth/login` | `{ email, password, client: "pwa", device_name }` | public; tokens go into HttpOnly cookies |
| POST | `/mobile/auth/register` | `{ name, email, password, confirmed_password }` | public |
| POST | `/mobile/auth/verify-email` | `{ email, otp }` | public |
| POST | `/mobile/auth/resend-otp` | `{ email }` | public |
| POST | `/mobile/auth/refresh` | `{ refresh_token }` | proxy |
| POST | `/mobile/auth/logout` | — | this device only |
| GET | `/mobile/auth/me` | — | profile + avatar metadata |
| GET | `/mobile/auth/sessions` | — | devices; `current` flag |
| DELETE | `/mobile/auth/sessions` | — | signs out every other device |
| DELETE | `/mobile/auth/sessions/:id` | — | signs one device out |
| POST | `/mobile/auth/avatar` | multipart `file` | JPEG/PNG/WebP, max 3 MB |
| DELETE | `/mobile/auth/avatar` | — | removes the avatar |
| GET | `/mobile/home-page` | — | dashboard |
| POST | `/mobile/get_categories` | `{}` | root subjects |
| GET | `/mobile/categories/:categoryId` | — | subcategories or leaf progress |
| GET | `/mobile/journey/roadmap` | `?category_id=` | levels + packages |
| GET | `/mobile/play/active` | — | current session or `null` |
| POST | `/mobile/play/start` | `{ package_id }` | starts or resumes |
| POST | `/mobile/play/:sessionId/answer` | `{ question_id, answer }` | graded, advances |
| POST | `/mobile/packages/unlock` | `{ package_id }` | spends coins (ledgered) |
| GET | `/mobile/leaderboard` | `?page=&page_size=` | all-time ranking* |
| GET | `/mobile/user/stats` | — | counters + derived rates |
| GET | `/mobile/wallet` | — | balance, streak, recent ledger |
| POST | `/mobile/wallet/rewards/claim` | — | claims today's streak reward |
| GET | `/mobile/wallet/coin-packages` | — | store bundles (purchase disabled) |
| GET | `/mobile/contests` | `?status=live\|upcoming\|ended&page=&limit=` | lifecycle tabs; each row carries `joined`, `myStatus`, `canJoin` |
| GET | `/mobile/contests/:contestId` | — | detail, prizes, capacity and `secondsUntilStart` |
| POST | `/mobile/contests/:contestId/join` | — | SCHEDULED or LIVE; pays the entry fee once (idempotent) |
| GET | `/mobile/contests/:contestId/session` | — | starts/resumes the timed attempt and serves the current question |
| POST | `/mobile/contests/:contestId/answer` | `{ question_id, answer }` | same answer shapes as play; 409 `time_up` after the attempt deadline |
| GET | `/mobile/contests/:contestId/leaderboard` | `?limit=` | live top N plus `me`; final after settlement |
| GET | `/mobile/contests/:contestId/my-result` | — | score, rank and prize (meaningful once the attempt is complete) |

\* The API accepts `type=weekly|monthly` but currently returns the all-time
ranking for every type; the UI labels it Global.

### Answer shapes (fixed by `grading.schema.ts`)

```jsonc
// MCQ
{ "selectedOptionId": "opt-2" }
// TRUE_FALSE
{ "answer": true }
// MULTI_SELECT
{ "selectedOptionIds": ["p1", "p2"] }
// FILL_BLANK
{ "blanks": [{ "id": "b1", "value": "5" }] }
// ORDER
{ "orderedIds": ["item-1", "item-2"] }
// MATCHING
{ "pairs": [{ "leftId": "l1", "rightId": "r1" }] }
```

An MCQ answer is **not** a bare string. `src/features/play/answers.ts` is the
single place that builds these shapes, and its unit tests pin them.


## PWA

- `src/app/manifest.ts` — standalone display with `display_override`, Learn /
  Leaderboard / Wallet shortcuts, 192/512/maskable icons.
- `public/sw.js` (v2) — resilient precache (`Promise.allSettled` so one missing
  icon cannot abort install), cache-first immutable `/_next/static/*` + icons,
  network-first navigations with a precached `/km/offline` or `/en/offline`
  fallback. API data, Server Actions and RSC payloads are **never** cached.
- `InstallPrompt` appears in both the signed-out and signed-in shells; it
  respects standalone mode and snoozes for 14 days.
- Security headers: `nosniff`, `DENY` framing, referrer policy, restricted
  permissions, DNS-prefetch off-policy, cross-domain policies, and HSTS in
  production. `/sw.js` is served no-store with a script-only CSP.

## Testing

```bash
npm run typecheck        # tsc --noEmit
npm run lint             # eslint
npm test                 # Vitest: helpers, dictionaries, answer shapes, QuizPlayer, ContestPlayer, contest status
npm run build            # production build + prerender
npm run check:bundle     # first-load JS budget (200 KB gzip; 210 KB for the two live screens with TanStack Query)
npm run e2e              # node e2e/prepare-db.mjs && playwright test
```

`npm run e2e`:
- recreates **only** the throwaway `damra_ci_check` database, runs migrations and
  the API seeder, then starts the API on `:3100` and the built PWA on `:3102`;
- covers the landing page, sign-up/verify/sign-in, token refresh, signed-in device sessions, the
  forwarded player IP, Home, Learn, starter quiz (five seeded types), coin
  unlock + MATCHING, daily reward, leaderboard, profile, manifest/SW headers and
  the offline fallback.

The build must exist before e2e (`npm run build && npm run e2e`).

## Known limitations (Core v1)

- **Contest prizes are settled admin-side.** Players can join, play and see live
  standings; prize coins are paid by an explicit admin settlement step, so they
  appear in the wallet only after the contest is settled. There is no push
  notification when a contest goes live.
- **Coin purchases are read-only.** The API can currently grant coins without a
  payment provider, so the store lists bundles but has no Buy action.
- **Avatars are private.** The mobile API exposes only avatar metadata; the UI
  uses initials after upload/removal and confirms the change via a flash notice.
  A public avatar-read endpoint is a follow-up.
- **Leaderboard periods.** The API accepts weekly/monthly but returns all-time;
  the UI labels the board Global.
- **Resume timer is display-only.** The session TTL is enforced by the API; the
  countdown in `QuizPlayer` is local and the server remains authoritative.
- **No offline play.** The SW caches only the shell/offline page; quizzes need a
  connection.

## Product notes

- Design system copy rules: sentence case, verbs on buttons, no emoji.
- Khmer is the default locale and defines the dictionary shape; `en.ts` must
  match it (a unit test enforces key parity and non-empty strings).
- Landing page copy promises only what works today. Update "What we're working on" when battles or
  exams ship.

