import type { ServedQuestion } from "@/features/play/types"

/** Contest lifecycle (DRAFT is never returned to players). */
export type ContestStatus = "SCHEDULED" | "LIVE" | "ENDED" | "SETTLED" | "CANCELLED"

export type ContestParticipationStatus = "JOINED" | "IN_PROGRESS" | "COMPLETED"

export interface PrizeTier {
  rank: number
  coins: number
}

/** Row shape shared by the contest list and detail endpoints. */
export interface ContestSummary {
  contestId: string
  title: string
  description: string | null
  status: ContestStatus
  thumbnailUrl: string | null
  /** Calendar dates, DD-MM-YYYY. */
  startDate: string
  endDate: string
  /** The same two with the hour (ISO). */
  startAt: string
  endAt: string
  timeLimitMinutes: number
  questionsCount: number
  entryFeeCoins: number
  totalPrizeCoins: number
  prizeDistribution: PrizeTier[]
  maxParticipants: number | null
  joined: boolean
  myStatus: ContestParticipationStatus | null
  /** Present on detail; absent on list rows. */
  participantCount?: number
  canJoin?: boolean
  secondsUntilStart?: number
}

/** The compact contest block on the Home dashboard. */
export interface FeaturedBattle {
  contestId: string
  title: string
  entryFeeCoins: number
  prizePoolCoins: number
  /** Calendar end date, kept for compatibility with older clients. */
  endsAt: string
  status: ContestStatus
  startDate: string
  endDate: string
  startAt: string
  endAt: string
  canJoin: boolean
  joined: boolean
  myStatus: ContestParticipationStatus | null
  participantCount: number
  maxParticipants: number | null
  secondsUntilStart: number
}

export interface ContestListData {
  items: ContestSummary[]
  total: number
  page: number
  limit: number
}

export interface ContestDetail extends ContestSummary {
  participantCount: number
  canJoin: boolean
  secondsUntilStart: number
}

/** `GET /mobile/contests/:id/session` — an attempt, or the state that blocks one. */
export interface ContestSession {
  contestId: string
  contestStatus: ContestStatus
  myStatus: ContestParticipationStatus
  currentQuestionIndex: number
  totalQuestions: number
  score: number
  remainingSeconds: number
  currentQuestion: ServedQuestion | null
}

/** `POST /mobile/contests/:id/answer` — grading, progress and the next question. */
export interface ContestAnswerData {
  isCorrect: boolean
  score: number
  currentQuestionIndex: number
  totalQuestions: number
  isFinished: boolean
  remainingSeconds?: number
  nextQuestion?: ServedQuestion | null
}

/** What the answer Server Action returns to the client player. */
export type ContestAnswerActionResult =
  | { ok: true; data: ContestAnswerData }
  | { ok: false; message: string; code?: "time-up" }

export interface ContestLeaderboardRow {
  rank: number
  name: string | null
  score: number
  timeTakenSeconds: number | null
  isMe: boolean
  prizeCoins: number | null
}

export interface ContestLeaderboard {
  contestId: string
  status: ContestStatus
  final: boolean
  totalRanked: number
  entries: ContestLeaderboardRow[]
  me: ContestLeaderboardRow | null
}

export interface ContestResult {
  contestId: string
  status: ContestStatus
  myStatus: ContestParticipationStatus
  score: number
  totalQuestions: number
  rank: number | null
  final: boolean
  prizeCoins: number | null
  entryFeePaid: number
}
