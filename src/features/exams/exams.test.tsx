import { afterEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import en from "@/i18n/en"
import { LiveQueries } from "@/lib/live"
import { ExamCountdown } from "./ExamCountdown"
import { ExamPlayer } from "./ExamPlayer"
import { examStep, formatWait } from "./labels"
import type { ExamNews, ExamSession, ExamSummary } from "./types"

const refresh = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => router }))
const router = { refresh }

type Mine = NonNullable<ExamSummary["myRegistration"]>
const mine = (over: Partial<Mine> = {}): Mine => ({ status: "REGISTERED", identityVerified: true, fullName: "Dara", score: null, rank: null, ...over })
const step = (status: ExamSummary["status"], myRegistration: Mine | null, resultsPublished = false) =>
  examStep({ status, myRegistration, resultsPublished, requiresIdentityVerification: true })

describe("examStep", () => {
  it("follows the exam from signing up to the result", () => {
    expect(step("REGISTRATION_OPEN", null)).toBe("signUp")
    expect(step("IN_PROGRESS", null)).toBe("late")
    expect(step("COMPLETED", null)).toBe("over")
    expect(step("UPCOMING", mine({ identityVerified: false }))).toBe("name")
    expect(step("UPCOMING", mine())).toBe("wait")
    expect(step("IN_PROGRESS", mine({ status: "IN_PROGRESS" }))).toBe("sit")
    expect(step("IN_PROGRESS", mine({ status: "COMPLETED" }))).toBe("sent")
    expect(step("COMPLETED", mine({ status: "COMPLETED" }), true)).toBe("result")
    expect(step("COMPLETED", mine())).toBe("missed")
    expect(step("CANCELLED", mine())).toBe("cancelled")
  })
})

describe("formatWait", () => {
  it("adds hours and days only when there are any", () => {
    expect(formatWait(65, en)).toBe("01:05")
    expect(formatWait(3_665, en)).toBe("01:01:05")
    expect(formatWait(2 * 86_400 + 60, en)).toBe("2 days 00:01:00")
  })
})

describe("ExamCountdown", () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    refresh.mockReset()
  })
  const wait = async (ms: number) => {
    await act(() => vi.advanceTimersByTimeAsync(ms))
    await act(() => vi.advanceTimersByTimeAsync(10)) // React draws when act ends: lets what that started finish
  }

  it("asks for the page again only when the start has moved or the exam has begun", async () => {
    vi.useFakeTimers()
    let news: ExamNews = { step: "wait", startAt: "10:00" }
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(news)))
    const props = { locale: "en", examId: "e1", t: en } as const
    const view = render(<ExamCountdown {...props} startAt="10:00" seconds={90} />, { wrapper: LiveQueries })
    await wait(61_000)
    expect(fetch).toHaveBeenCalledWith("/en/exams/e1/state", { cache: "no-store" })
    expect(refresh).not.toHaveBeenCalled()

    news = { step: "wait", startAt: "10:05" }
    await wait(30_000) // at zero it asks at once
    expect(refresh).toHaveBeenCalled()
    view.rerender(<ExamCountdown {...props} startAt="10:05" seconds={5} />)
    refresh.mockReset()
    await wait(4_000)
    expect(refresh).not.toHaveBeenCalled()

    news = { step: "sit", startAt: "10:05" }
    await wait(7_000)
    expect(refresh).toHaveBeenCalled()
  })
})

describe("ExamPlayer", () => {
  const session: ExamSession = {
    examId: "e1",
    title: "Maths",
    status: "IN_PROGRESS",
    myStatus: "IN_PROGRESS",
    identityVerified: true,
    currentQuestionIndex: 0,
    totalQuestions: 1,
    remainingSeconds: 600,
    currentQuestion: {
      questionId: "q1",
      questionType: "TRUE_FALSE",
      scenarioEn: null,
      scenarioKh: null,
      questionTextEn: "Is it?",
      questionTextKh: "",
      imageUrl: null,
      content: {},
      timeLimitSeconds: null,
      index: 0,
      total: 1,
    },
  }

  it("keeps the question and the answer when sending fails, and never says if it was right", async () => {
    const answer = vi.fn().mockResolvedValueOnce({ ok: false, message: "Offline" })
    render(<ExamPlayer locale="en" initial={session} labels={en.exams} playLabels={en.play} answerAction={answer} />)
    const send = () => act(async () => fireEvent.click(screen.getByRole("button", { name: en.play.submit })))
    fireEvent.click(screen.getByLabelText(en.play.true))
    await send()
    expect(screen.getByText("Offline")).toBeTruthy()
    expect(screen.getByLabelText(en.play.true)).toHaveProperty("checked", true)
    answer.mockResolvedValueOnce({ ok: true, progress: { question: null, index: 1, remainingSeconds: 590, finished: true, coinsEarned: 20 } })
    await send()
    expect(screen.getByText(en.exams.sent)).toBeTruthy()
    expect(screen.getByText("You earned 20 coins for finishing.")).toBeTruthy()
    expect(screen.queryByText(en.play.correct)).toBeNull()
  })
})
