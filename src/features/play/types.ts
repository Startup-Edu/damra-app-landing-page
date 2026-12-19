/**
 * Shared play contracts. Lives outside `src/server` so the QuizPlayer client
 * island and unit tests can use them without importing server-only code.
 * Shapes mirror the mobile API's camelCased responses.
 */
export type QuestionType = "MCQ" | "MULTI_SELECT" | "MATCHING" | "TRUE_FALSE" | "FILL_BLANK" | "ORDER"

export const QUESTION_TYPES: QuestionType[] = ["MCQ", "MULTI_SELECT", "MATCHING", "TRUE_FALSE", "FILL_BLANK", "ORDER"]

export interface AnswerItem {
  id: string
  text?: string
  textEn?: string
  textKh?: string
}

export interface QuestionContent {
  options?: AnswerItem[]
  items?: AnswerItem[]
  leftItems?: AnswerItem[]
  rightItems?: AnswerItem[]
  /** The dashboard's names for leftItems and rightItems. */
  leftSide?: AnswerItem[]
  rightSide?: AnswerItem[]
  blanksCount?: number
  [key: string]: unknown
}

export interface ServedQuestion {
  questionId: string
  questionType: QuestionType
  scenarioEn: string | null
  scenarioKh: string | null
  questionTextEn: string
  questionTextKh: string
  imageUrl: string | null
  content: QuestionContent
  timeLimitSeconds: number | null
  index: number
  total: number
}

export interface PlaySnapshot {
  sessionId: string
  status: string
  packageTitle: string
  currentIndex: number
  total: number
  score: number
  answeredCount: number
  correctCount: number
  elapsedSeconds: number
  remainingSeconds: number
  currentQuestion: ServedQuestion | null
}

export interface ReviewItem {
  index: number
  questionId: string
  questionType: QuestionType
  questionTextEn: string
  questionTextKh: string
  imageUrl: string | null
  content: QuestionContent
  timeLimitSeconds: number | null
  isCorrect: boolean | null
  late: boolean
  scoreEarned: number
  xpEarned: number
  userAnswer: unknown
  correctAnswer: unknown
  explanationEn: string | null
  explanationKh: string | null
}

export interface PlaySummary {
  status: string
  score: number
  correctCount: number
  totalQuestions: number
  bankedXp: number
  bankedScore: number
  review: ReviewItem[]
}

export interface AnswerResult {
  isCorrect: boolean
  late: boolean
  scoreEarned: number
  xpEarned: number
  explanationEn: string | null
  explanationKh: string | null
}

export interface AnswerResponse {
  result: AnswerResult
  score: number
  completed: boolean
  summary?: PlaySummary
  nextQuestion?: ServedQuestion | null
  currentIndex?: number
  total?: number
}

/** What the answer Server Action returns to the client island. */
export type AnswerActionResult = { ok: true; data: AnswerResponse } | { ok: false; message: string }
