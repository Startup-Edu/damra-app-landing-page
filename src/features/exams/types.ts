import type { ReviewItem, ServedQuestion } from "@/features/play/types"
import type { ExamStep } from "./labels"

export type ExamStatus = "UPCOMING" | "REGISTRATION_OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"

export interface ExamSummary {
  examId: string
  title: string
  description: string | null
  status: ExamStatus
  /** ISO, with the hour. */
  startAt: string
  endAt: string
  timeLimitMinutes: number
  questionsCount: number
  requiresIdentityVerification: boolean
  resultsPublished: boolean
  myRegistration: {
    status: "REGISTERED" | "IN_PROGRESS" | "COMPLETED"
    identityVerified: boolean
    fullName: string | null
    /** Null until the teacher publishes the results. */
    score: number | null
    rank: number | null
  } | null
}

export interface ExamDetail extends ExamSummary {
  registeredCount: number
  countdownSeconds: number
}

/** What the waiting page asks for: is there something else to do now, or a new start time? */
export interface ExamNews {
  step: ExamStep
  startAt: string
}

export interface ExamReview extends ExamSummary {
  totalRanked: number
  review: ReviewItem[]
}

export interface ExamSession {
  examId: string
  title: string
  status: ExamStatus
  myStatus: "REGISTERED" | "IN_PROGRESS" | "COMPLETED"
  identityVerified: boolean
  currentQuestionIndex: number
  totalQuestions: number
  remainingSeconds: number
  currentQuestion: ServedQuestion | null
}

export interface ExamAnswerData {
  currentQuestionIndex: number
  remainingSeconds: number
  isFinished: boolean
  coinsEarned: number
  nextQuestion: ServedQuestion | null
}

/** Where the student stands after sending an answer. `question` is null once there is nothing left to answer. */
export interface ExamProgress {
  question: ServedQuestion | null
  index: number
  remainingSeconds: number
  finished: boolean
  coinsEarned: number
}

export type ExamAnswerResult = { ok: true; progress: ExamProgress } | { ok: false; message: string }

export interface StudentVerification {
  status: "NONE" | "PENDING" | "APPROVED" | "REJECTED"
  fullName?: string
  gradeId?: string
  rejectReason?: string | null
}

export interface Grade {
  id: string
  nameEn: string
  nameKh: string
}
