import { format } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { formatCountdown } from "@/features/play/answers"
import type { ExamStatus, ExamSummary } from "./types"

type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info"

const TONES: Record<ExamStatus, Tone> = { UPCOMING: "info", REGISTRATION_OPEN: "brand", IN_PROGRESS: "danger", COMPLETED: "neutral", CANCELLED: "neutral" }

export const examBadge = (status: ExamStatus, t: Dictionary): { text: string; tone: Tone } => ({ text: t.exams.status[status], tone: TONES[status] })

/** What the student can do with an exam right now. */
export type ExamStep = "signUp" | "late" | "over" | "name" | "wait" | "sit" | "sent" | "result" | "missed" | "cancelled"

export function examStep(exam: Pick<ExamSummary, "status" | "requiresIdentityVerification" | "resultsPublished" | "myRegistration">): ExamStep {
  const mine = exam.myRegistration
  if (exam.status === "CANCELLED") return "cancelled"
  if (!mine) {
    if (exam.status === "COMPLETED") return "over"
    // Once it runs, only the teacher's code lets a latecomer in.
    return exam.status === "IN_PROGRESS" ? "late" : "signUp"
  }
  if (mine.status === "COMPLETED") return exam.resultsPublished ? "result" : "sent"
  if (exam.status === "COMPLETED") return "missed"
  if (exam.requiresIdentityVerification && !mine.identityVerified) return "name"
  return exam.status === "IN_PROGRESS" ? "sit" : "wait"
}

/** "2 days 03:15:09" for a wait that may be long; formatCountdown only has minutes. */
export function formatWait(seconds: number, t: Dictionary): string {
  const days = Math.floor(seconds / 86_400)
  const hours = Math.floor((seconds % 86_400) / 3600)
  const time = (hours || days ? `${String(hours).padStart(2, "0")}:` : "") + formatCountdown(seconds % 3600)
  return days ? format(t.exams.inDays, { days, time }) : time
}
