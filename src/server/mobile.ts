import "server-only"
import { api } from "./api"
import type { BattleAnswerData, BattleState, BattleSummary } from "@/features/battles/types"
import type { ExamAnswerData, ExamDetail, ExamReview, ExamSession, ExamSummary, Grade, StudentVerification } from "@/features/exams/types"
import type { AnswerResponse, PlaySnapshot, ReviewItem } from "@/features/play/types"
import type {
  ContestAnswerData,
  ContestDetail,
  ContestLeaderboard,
  ContestListData,
  ContestResult,
  ContestSession,
  FeaturedBattle,
} from "@/features/contests/types"

/** The player's own photo. It is private: `url` works for an hour. */
export interface AvatarInfo {
  fileId: string
  originalName: string | null
  fileName: string
  url?: string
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
  /** `rank` is null in a week or month without points. */
  userRank: { rank: number | null; coins: number; xp: number; totalScore: number }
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

export type RankingType = "weekly" | "monthly" | "global"

export const HISTORY_TYPES = ["quiz", "battle", "exam", "contest"] as const
export type HistoryType = (typeof HISTORY_TYPES)[number]

export interface HistoryItem {
  id: string
  title: string | null
  /** Battles have a subject instead of a title. */
  subject?: { nameEn: string; nameKh: string } | null
  finishedAt: string
  score: number | null
  correctCount?: number
  totalQuestions: number | null
  rank?: number | null
  outcome?: "WON" | "LOST" | "DRAW"
  /** False while exam results aren't published or a contest isn't settled. */
  final: boolean
}

export interface QuizReview {
  sessionId: string
  title: string | null
  finishedAt: string
  score: number
  correctCount: number
  totalQuestions: number
  review: ReviewItem[]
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

/** `GET /mobile/leaderboard` — this week, this month (Cambodian time) or all time. */
export async function getLeaderboard(locale: string, type: RankingType, page = 1, pageSize = 20): Promise<LeaderboardData> {
  const query = new URLSearchParams({ type, page: String(page), page_size: String(pageSize) })
  return (await api<LeaderboardData>(`/mobile/leaderboard?${query}`, { locale })).data
}

/** `GET /mobile/history` — finished quizzes, battles, exams or contests, newest first. */
export async function getHistory(locale: string, type: HistoryType, page = 1): Promise<{ items: HistoryItem[]; page: number; hasMore: boolean }> {
  const query = new URLSearchParams({ type, page: String(page) })
  return (await api<{ items: HistoryItem[]; page: number; hasMore: boolean }>(`/mobile/history?${query}`, { locale })).data
}

/** `GET /mobile/history/quizzes/:id` — a finished quiz with its answers. */
export async function getQuizReview(locale: string, sessionId: string): Promise<QuizReview> {
  return (await api<QuizReview>(`/mobile/history/quizzes/${encodeURIComponent(sessionId)}`, { locale })).data
}

/** `GET /mobile/battles` — the player's open rooms and running battles. */
export async function getBattles(locale: string): Promise<BattleSummary[]> {
  return (await api<BattleSummary[]>("/mobile/battles", { locale })).data
}

/** `GET /mobile/battles/:id` — only for its players (403 otherwise). */
export async function getBattle(locale: string, battleId: string): Promise<BattleState> {
  return (await api<BattleState>(`/mobile/battles/${encodeURIComponent(battleId)}`, { locale })).data
}

/** `GET /mobile/exams/mine` — joined exams that aren't over, soonest first. */
export async function getMyExams(locale: string): Promise<ExamSummary[]> {
  return (await api<ExamSummary[]>("/mobile/exams/mine", { locale })).data
}

/** `GET /mobile/exams` — the school's exams; 403 without an approved student ID. */
export async function getSchoolExams(locale: string): Promise<ExamSummary[]> {
  // shortcut: the first 50 open exams, page through them when a school runs more at once
  return (await api<{ items: ExamSummary[] }>("/mobile/exams?page_size=50", { locale })).data.items
}

export async function getExam(locale: string, examId: string): Promise<ExamDetail> {
  return (await api<ExamDetail>(`/mobile/exams/${encodeURIComponent(examId)}`, { locale })).data
}

/** `GET /mobile/exams/:id/session` — the current question; the first call starts the attempt. */
export async function getExamSession(locale: string, examId: string): Promise<ExamSession> {
  return (await api<ExamSession>(`/mobile/exams/${encodeURIComponent(examId)}/session`, { locale })).data
}

/** `GET /mobile/exams/:id/review` — 409 until the teacher publishes the results. */
export async function getExamReview(locale: string, examId: string): Promise<ExamReview> {
  return (await api<ExamReview>(`/mobile/exams/${encodeURIComponent(examId)}/review`, { locale })).data
}

export async function getStudentVerification(locale: string): Promise<StudentVerification> {
  return (await api<StudentVerification>("/mobile/exams/verification-status", { locale })).data
}

export async function getGrades(locale: string): Promise<Grade[]> {
  return (await api<Grade[]>("/mobile/grades", { locale })).data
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

export async function createBattle(
  locale: string,
  input: { categoryId?: string; packageId?: string; questions: number; players: number },
): Promise<BattleSummary> {
  const body = {
    mode: input.players > 2 ? "GROUP" : "ONE_VS_ONE",
    category_id: input.categoryId || undefined,
    package_id: input.packageId || undefined,
    questions_per_battle: input.questions,
    max_participants: input.players,
  }
  return (await api<BattleSummary>("/mobile/battles", { body, locale })).data
}

export async function joinBattle(locale: string, roomCode: string): Promise<BattleSummary> {
  return (await api<BattleSummary>("/mobile/battles/join", { body: { room_code: roomCode }, locale })).data
}

export async function startBattle(locale: string, battleId: string): Promise<BattleState> {
  return (await api<BattleState>(`/mobile/battles/${encodeURIComponent(battleId)}/start`, { method: "POST", locale })).data
}

/** Leaves a waiting room (the host closes it), or gives up a running battle. */
export async function leaveBattle(locale: string, battleId: string): Promise<void> {
  await api(`/mobile/battles/${encodeURIComponent(battleId)}/leave`, { method: "POST", locale })
}

export async function submitBattleAnswer(locale: string, battleId: string, questionId: string, answer: unknown): Promise<BattleAnswerData> {
  return (await api<BattleAnswerData>("/mobile/battles/answer", { body: { battle_id: battleId, question_id: questionId, answer }, locale })).data
}

/** The teacher's code and the student's real name are enough to sit the exam. */
export async function joinExamByCode(locale: string, code: string, fullName: string): Promise<{ examId: string }> {
  return (await api<{ examId: string }>("/mobile/exams/join-by-code", { body: { exam_code: code, full_name: fullName }, locale })).data
}

export async function registerForExam(locale: string, examId: string): Promise<void> {
  await api(`/mobile/exams/${encodeURIComponent(examId)}/register`, { method: "POST", locale })
}

export async function setExamName(locale: string, examId: string, fullName: string): Promise<void> {
  await api(`/mobile/exams/${encodeURIComponent(examId)}/verify-identity`, { body: { exam_id: examId, full_name: fullName }, locale })
}

export async function submitExamAnswer(locale: string, examId: string, questionId: string, answer: unknown): Promise<ExamAnswerData> {
  return (await api<ExamAnswerData>("/mobile/exams/answer", { body: { exam_id: examId, question_id: questionId, answer }, locale })).data
}

/** Uploads the photo (private), then sends the request an administrator checks. */
export async function sendStudentId(locale: string, input: { fullName: string; gradeId: string; photo: File }): Promise<void> {
  const formData = new FormData()
  formData.set("file", input.photo)
  const { fileId } = (await api<{ fileId: string }>("/mobile/files/upload", { formData, locale, timeoutMs: 30_000 })).data
  await api("/mobile/exams/verify-student", { body: { full_name: input.fullName, grade_id: input.gradeId, student_id_card_file_id: fileId }, locale })
}

export async function renamePlayer(locale: string, name: string): Promise<void> {
  await api("/mobile/auth/me", { method: "PATCH", body: { name }, locale })
}

export async function changePassword(locale: string, current: string, password: string, confirmed: string): Promise<void> {
  await api("/mobile/auth/change-password", { body: { current_password: current, password, confirmed_password: confirmed }, locale })
}

export async function deleteAccount(locale: string, password: string): Promise<void> {
  await api("/mobile/auth/delete-account", { body: { password }, locale })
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
  return (await api<AvatarInfo>("/mobile/auth/avatar", { formData, locale, timeoutMs: 30_000 })).data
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
