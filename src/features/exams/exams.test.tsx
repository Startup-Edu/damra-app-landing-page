import { describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import en from "@/i18n/en"
import { ExamPlayer } from "./ExamPlayer"
import { examStep, formatWait } from "./labels"
import type { ExamSession, ExamSummary } from "./types"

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
