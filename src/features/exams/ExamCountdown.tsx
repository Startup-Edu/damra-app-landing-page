"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import type { Dictionary } from "@/i18n/km"
import { useCountdown } from "@/lib/use-countdown"
import { formatWait } from "./labels"

/** Waits for the exam: at zero the page is asked for again, which brings the start button. */
export function ExamCountdown({ seconds, t }: { seconds: number; t: Dictionary }) {
  const router = useRouter()
  const left = useCountdown(seconds)
  const due = left === 0
  useEffect(() => {
    if (due) router.refresh()
    // Before: the teacher may move the start. After: until the exam has really begun.
    const timer = window.setInterval(() => router.refresh(), due ? 5_000 : 60_000)
    return () => window.clearInterval(timer)
  }, [due, router])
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
