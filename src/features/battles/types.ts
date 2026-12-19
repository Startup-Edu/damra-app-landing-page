import type { ServedQuestion } from "@/features/play/types"

export type BattleStatus = "WAITING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"

/** A room in the player's list, and the answer to creating or joining one. */
export interface BattleSummary {
  battleId: string
  roomCode: string
  status: BattleStatus
  maxParticipants: number
  participantsCount: number
  subject?: { nameEn: string; nameKh: string } | null
}

export interface BattlePlayer {
  userId: string
  name: string | null
  avatarUrl: string | null
  isMe: boolean
  isHost: boolean
  score: number
  answeredCount: number
  correctCount: number
  rank: number | null
  timeTakenSeconds: number | null
  finishedAt: string | null
}

/** `GET /mobile/battles/:id` — everything the battle screen shows, asked again every 2 seconds. */
export interface BattleState {
  battleId: string
  roomCode: string
  status: BattleStatus
  subject: { nameEn: string; nameKh: string } | null
  categoryId: string | null
  packageId: string | null
  isHost: boolean
  maxParticipants: number
  winnerUserId: string | null
  isDraw: boolean
  prizeCoins: number | null
  remainingSeconds: number
  myScore: number
  myFinished: boolean
  /** Also the number of questions this player has answered. */
  currentQuestionIndex: number
  totalQuestions: number
  currentQuestion: ServedQuestion | null
  participants: BattlePlayer[]
}

export interface BattleAnswerData {
  isCorrect: boolean
  scoreEarned: number
  myScore: number
  isFinished: boolean
  currentQuestionIndex: number
  nextQuestion: ServedQuestion | null
}

/** Server Actions answer with a result instead of redirecting, so a flaky answer doesn't lose the screen. */
export type BattleActionResult = { ok: true; battle: BattleState } | { ok: false; message: string }
export type BattleAnswerResult = { ok: true; answer: BattleAnswerData } | BattleActionResult
