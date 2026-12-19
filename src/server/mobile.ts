import "server-only"
import { api } from "./api"
import type { AnswerResponse, PlaySnapshot } from "@/features/play/types"
import type {
  ContestAnswerData,
  ContestDetail,
  ContestLeaderboard,
  ContestListData,
  ContestResult,
  ContestSession,
  FeaturedBattle,
} from "@/features/contests/types"

/** Metadata for an uploaded avatar (the image itself is private). */
export interface AvatarInfo {
  fileId: string
  originalName: string | null
  fileName: string
}

export interface HomeData {
  userSummary: {
    id: string
    name: string
    email: string
    avatar?: AvatarInfo | null
    coins: number
    score: number
    xp: number
    rank: number
  }
  continueLearning: {
    categoryId: string | null
    categoryName: string | null
    type: string
    packageTitle: string
    levelNumber: number
    currentQuestionIndex: number
    totalQuestions: number
    progressPercentage: number
    timerRemainingSeconds: number
  }
  featuredBattle: FeaturedBattle | null
  quizCollection: Array<{ id: string; name: string; slug: string; subcategoriesCount: number }>
}

export interface CategorySummary {
  id: string
  name: string
  slug: string
  parentId: string | null
  subcategoriesCount: number
}

export interface CategoryProgress {
  highestCompletedSequence: number
  totalLevels: number
  completedPercentage: number
}

export interface CategoryParent {
  id: string
  name: string
  slug: string
  hasSubcategories: true
  subcategories: Array<{ id: string; name: string; slug: string; progress: CategoryProgress }>
}

export interface CategoryLeaf {
  id: string
  name: string
  slug: string
  hasSubcategories: false
  progress: CategoryProgress
}

export type CategoryDetails = CategoryParent | CategoryLeaf

export interface RoadmapPackage {
  id: string
  title: string
  description: string | null
  isFree: boolean
  priceCoins: number
  isUnlocked: boolean
  canUnlock: boolean
  questionsPerSession: number | null
}

export interface RoadmapNode {
  id: string
  title: string
  description: string | null
  sequenceOrder: number
  status: "completed" | "unlocked" | "locked"
  isUnlocked: boolean
  packages: RoadmapPackage[]
  highestCorrect?: number
  percentage?: number | null
}

export interface Roadmap {
  category: { id: string; name: string; slug: string }
  grade: { id: string; name: string } | null
  userProgress: CategoryProgress
  roadmapNodes: RoadmapNode[]
}

export interface UnlockResult {
  packageId: string
  unlocked: boolean
  remainingCoins: number
}

export type StartQuizResult = PlaySnapshot & { resumed: boolean }

export interface LeaderboardEntry {
  rank: number
  userId: string
  name: string
  avatarUrl: string | null
  coins: number
  xp: number
  totalScore: number
  quizzesPlayed: number
  correctAnswers: number
}

export interface LeaderboardData {
  items: LeaderboardEntry[]
  userRank: { rank: number; coins: number; xp: number; totalScore: number }
  pageNumber: number
  pageSize: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
  empty: boolean
}

export interface WalletData {
  coins: number
  totalEarnings: number
  dailyRewardStatus: {
    currentStreak: number
    claimedToday: boolean
    nextRewardCoins: number
    rewardSchedule: Record<string, number>
  }
  transactions: Array<{ id: string; amount: number; type: string; description: string; createdAt: string }>
}

export interface CoinPackage {
  id: string
  coins: number
  priceUsd: number
  title: string
}

export interface UserStats {
  userId: string
  name: string
  email: string
  avatarUrl: string | null
  coins: number
  xp: number
  totalScore: number
  globalRank: number
  quizzesPlayed: number
  questionsAnswered: number
  correctAnswers: number
  accuracyPercentage: number
  battlesWon: number
  battlesLost: number
  battleWinRate: number
  totalEarnings: number
}

export interface DeviceSession {
  id: string
  client: "pwa" | "native" | "other"
  deviceName: string | null
  createdAt: string
  lastUsedAt: string
  current: boolean
}

/* ------------------------------- reads ------------------------------- */

/** `GET /mobile/home-page` — summary, resume widget, featured contest, collections. */
export async function getHome(locale: string): Promise<HomeData> {
  return (await api<HomeData>("/mobile/home-page", { locale })).data
}

/** `GET /mobile/contests?status=` — visible contests, grouped by lifecycle. */
export async function getContests(
  locale: string,
  status?: "upcoming" | "live" | "ended",
  page = 1,
  limit = 20,
): Promise<ContestListData> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (status) query.set("status", status)
  return (await api<ContestListData>(`/mobile/contests?${query}`, { locale })).data
}

/** `GET /mobile/contests/:id` — details, capacity, joinability and the caller's entry. */
export async function getContest(locale: string, contestId: string): Promise<ContestDetail> {
  return (await api<ContestDetail>(`/mobile/contests/${encodeURIComponent(contestId)}`, { locale })).data
}

/** `GET /mobile/contests/:id/session` — starts/resumes the attempt and serves the current question. */
export async function getContestSession(locale: string, contestId: string): Promise<ContestSession> {
  return (await api<ContestSession>(`/mobile/contests/${encodeURIComponent(contestId)}/session`, { locale })).data
}

/** `GET /mobile/contests/:id/leaderboard` — top finishers plus the caller's position. */
export async function getContestLeaderboard(locale: string, contestId: string, limit = 20): Promise<ContestLeaderboard> {
  const query = new URLSearchParams({ limit: String(limit) })
  return (await api<ContestLeaderboard>(`/mobile/contests/${encodeURIComponent(contestId)}/leaderboard?${query}`, { locale }))
    .data
}

/** `GET /mobile/contests/:id/my-result` — the caller's score, rank and prize. */
export async function getContestResult(locale: string, contestId: string): Promise<ContestResult> {
  return (await api<ContestResult>(`/mobile/contests/${encodeURIComponent(contestId)}/my-result`, { locale })).data
}

/** `POST /mobile/get_categories` — active root subjects. */
export async function getCategories(locale: string): Promise<CategorySummary[]> {
  return (await api<CategorySummary[]>("/mobile/get_categories", { method: "POST", body: {}, locale })).data
}

/** `GET /mobile/categories/:id` — subcategory progress, or a leaf's own progress. */
export async function getCategoryDetails(locale: string, categoryId: string): Promise<CategoryDetails> {
  return (await api<CategoryDetails>(`/mobile/categories/${encodeURIComponent(categoryId)}`, { locale })).data
}

/** `GET /mobile/journey/roadmap?category_id=` — the ordered levels and their packages. */
export async function getRoadmap(locale: string, categoryId: string): Promise<Roadmap> {
  const query = new URLSearchParams({ category_id: categoryId })
  return (await api<Roadmap>(`/mobile/journey/roadmap?${query}`, { locale })).data
}

/** `GET /mobile/play/active` — the player's current quiz, or null. */
export async function getActiveSession(locale: string): Promise<PlaySnapshot | null> {
  return (await api<PlaySnapshot | null>("/mobile/play/active", { locale })).data
}

/** `GET /mobile/leaderboard?page=` — global ranking (all-time; the API ignores period). */
export async function getLeaderboard(locale: string, page = 1, pageSize = 20): Promise<LeaderboardData> {
  const query = new URLSearchParams({ page: String(page), page_size: String(pageSize) })
  return (await api<LeaderboardData>(`/mobile/leaderboard?${query}`, { locale })).data
}

/** `GET /mobile/wallet` — balance, streak status and recent ledger entries. */
export async function getWallet(locale: string): Promise<WalletData> {
  return (await api<WalletData>("/mobile/wallet", { locale })).data
}

/** `GET /mobile/wallet/coin-packages` — store bundles (purchase is disabled until payments ship). */
export async function getCoinPackages(locale: string): Promise<CoinPackage[]> {
  return (await api<{ packages: CoinPackage[] }>("/mobile/wallet/coin-packages", { locale })).data.packages
}

/** `GET /mobile/user/stats` — progress counters and derived rates. */
export async function getStats(locale: string): Promise<UserStats> {
  return (await api<UserStats>("/mobile/user/stats", { locale })).data
}

/** `GET /mobile/auth/sessions` — signed-in devices, current one flagged. */
export async function getSessions(locale: string): Promise<DeviceSession[]> {
  return (await api<DeviceSession[]>("/mobile/auth/sessions", { locale })).data
}

/* ------------------------------- writes ------------------------------ */
/** `POST /mobile/play/start` — starts a quiz, or resumes the active one. */
export async function startQuiz(locale: string, packageId: string): Promise<StartQuizResult> {
  return (await api<StartQuizResult>("/mobile/play/start", { method: "POST", body: { package_id: packageId }, locale })).data
}

/** `POST /mobile/play/:sessionId/answer` — grade one answer and advance. */
export async function submitAnswer(locale: string, sessionId: string, questionId: string, answer: unknown): Promise<AnswerResponse> {
  return (
    await api<AnswerResponse>(`/mobile/play/${encodeURIComponent(sessionId)}/answer`, {
      method: "POST",
      body: { question_id: questionId, answer },
      locale,
    })
  ).data
}

/** `POST /mobile/contests/:id/join` — pays the entry fee once and registers the player. */
export async function joinContest(
  locale: string,
  contestId: string,
): Promise<{ contestId: string; joined: boolean; alreadyJoined: boolean; entryFeePaid: number }> {
  return (await api<{ contestId: string; joined: boolean; alreadyJoined: boolean; entryFeePaid: number }>(
    `/mobile/contests/${encodeURIComponent(contestId)}/join`,
    { method: "POST", locale },
  )).data
}

/** `POST /mobile/contests/:id/answer` — grades one answer and returns the next question. */
export async function submitContestAnswer(
  locale: string,
  contestId: string,
  questionId: string,
  answer: unknown,
): Promise<ContestAnswerData> {
  return (await api<ContestAnswerData>(`/mobile/contests/${encodeURIComponent(contestId)}/answer`, {
    method: "POST",
    body: { question_id: questionId, answer },
    locale,
  })).data
}

/** `POST /mobile/packages/unlock` — buys access with coins (ledgered server-side). */
export async function unlockPackage(locale: string, packageId: string): Promise<UnlockResult> {
  return (await api<UnlockResult>("/mobile/packages/unlock", { method: "POST", body: { package_id: packageId }, locale })).data
}

/** `POST /mobile/wallet/rewards/claim` — claims today's streak reward. */
export async function claimDailyReward(locale: string): Promise<{ claimedCoins: number; currentStreak: number; newCoinBalance: number }> {
  return (await api<{ claimedCoins: number; currentStreak: number; newCoinBalance: number }>("/mobile/wallet/rewards/claim", { method: "POST", locale })).data
}

/** `POST /mobile/auth/avatar` — uploads a private avatar (multipart `file`). */
export async function uploadAvatar(locale: string, file: File): Promise<AvatarInfo> {
  const formData = new FormData()
  formData.set("file", file)
  return (await api<AvatarInfo>("/mobile/auth/avatar", { formData, locale })).data
}

export async function deleteAvatar(locale: string): Promise<void> {
  await api("/mobile/auth/avatar", { method: "DELETE", locale })
}

/** `DELETE /mobile/auth/sessions` — signs out every other device. */
export async function revokeOtherSessions(locale: string): Promise<{ signedOut: number }> {
  return (await api<{ signedOut: number }>("/mobile/auth/sessions", { method: "DELETE", locale })).data
}

/** `DELETE /mobile/auth/sessions/:id` — signs one device out. */
export async function revokeSession(locale: string, sessionId: string): Promise<void> {
  await api(`/mobile/auth/sessions/${encodeURIComponent(sessionId)}`, { method: "DELETE", locale })
}
