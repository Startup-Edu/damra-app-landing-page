"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { fetchState } from "@/lib/live"
import { useCountdown } from "@/lib/use-countdown"
import { formatWait } from "./labels"
import type { ExamNews } from "./types"

export interface ExamCountdownProps {
  locale: Locale
  examId: string
  startAt: string
  seconds: number
  t: Dictionary
}

/** Waits for the exam; once it has begun, or the teacher moved the start, the page is asked for again. */
export function ExamCountdown({ locale, examId, startAt, seconds, t }: ExamCountdownProps) {
  const router = useRouter()
  const left = useCountdown(seconds)
  const due = left === 0
  const { data, dataUpdatedAt, refetch } = useQuery({
    queryKey: ["exam", examId],
    queryFn: () => fetchState<ExamNews>(`/${locale}/exams/${examId}/state`),
    refetchInterval: due ? 5_000 : 60_000,
  })
  useEffect(() => {
    if (due) void refetch()
  }, [due, refetch])
  const changed = data !== undefined && (data.step !== "wait" || data.startAt !== startAt)
  useEffect(() => {
    // Runs again after every answer, in case the page itself couldn't be had.
    if (changed) router.refresh()
  }, [changed, dataUpdatedAt, router])
  return (
    <div className="text-center">
      <p className="body-sm text-ink-muted">{t.exams.startsIn}</p>
      <p className="h1 mt-1 tabular-nums text-ink" role="timer">
        {formatWait(left, t)}
      </p>
      <p className="body-sm mt-2 text-ink-muted">{t.exams.waitHint}</p>
    </div>
  )
}
