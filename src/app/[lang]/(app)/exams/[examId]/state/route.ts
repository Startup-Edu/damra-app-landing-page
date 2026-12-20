import { unstable_rethrow } from "next/navigation"
import { examStep } from "@/features/exams/labels"
import type { ExamNews } from "@/features/exams/types"
import { ApiError } from "@/lib/api-core"
import { getExam } from "@/server/mobile"

/** What ExamCountdown asks for while a student waits. The API's address and the player's token stay on our server. */
export async function GET(_req: Request, { params }: { params: Promise<{ lang: string; examId: string }> }) {
  const { lang, examId } = await params
  try {
    const exam = await getExam(lang, examId)
    return Response.json({ step: examStep(exam), startAt: exam.startAt } satisfies ExamNews, { headers: { "cache-control": "no-store" } })
  } catch (error) {
    unstable_rethrow(error)
    return Response.json(null, { status: (error instanceof ApiError && error.status) || 503 })
  }
}
