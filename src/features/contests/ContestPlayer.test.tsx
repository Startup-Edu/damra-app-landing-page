import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import en from "@/i18n/en"
import type { ServedQuestion } from "@/features/play/types"
import type { ContestAnswerActionResult, ContestSession } from "./types"
import { ContestPlayer } from "./ContestPlayer"

function served(partial: Partial<ServedQuestion> & Pick<ServedQuestion, "questionId" | "questionType">): ServedQuestion {
  return {
    scenarioEn: null,
    scenarioKh: null,
    questionTextEn: "Question?",
    questionTextKh: "សំណួរ?",
    imageUrl: null,
    content: {},
    timeLimitSeconds: 30,
    index: 0,
    total: 2,
    ...partial,
  }
}

function session(question: ServedQuestion, total = 2): ContestSession {
  return {
    contestId: "01M9N8WE8EKF4M1SA5CQ141N9E",
    contestStatus: "LIVE",
    myStatus: "IN_PROGRESS",
    currentQuestionIndex: 0,
    totalQuestions: total,
    score: 0,
    remainingSeconds: 600,
    currentQuestion: question,
  }
}

const answer = vi.fn<(locale: string, contestId: string, questionId: string, value: unknown) => Promise<ContestAnswerActionResult>>()

const props = {
  locale: "en" as const,
  labels: en.play,
  contestLabels: en.contests,
  answerAction: answer,
  contestHref: "/en/contests/01M9N8WE8EKF4M1SA5CQ141N9E",
}

describe("ContestPlayer", () => {
  it("submits the contest answer shape and advances to the returned question", async () => {
    answer.mockReset()
    const second = served({ questionId: "q2", questionType: "TRUE_FALSE", questionTextEn: "The sky is blue.", index: 1 })
    answer.mockResolvedValue({
      ok: true,
      data: {
        isCorrect: true,
        score: 1,
        currentQuestionIndex: 1,
        totalQuestions: 2,
        isFinished: false,
        remainingSeconds: 590,
        nextQuestion: second,
      },
    })

    render(
      <ContestPlayer
        {...props}
        initial={session(
          served({
            questionId: "q1",
            questionType: "MCQ",
            questionTextEn: "What is x?",
            content: { options: [{ id: "opt-1", text: "2" }, { id: "opt-2", text: "3" }] },
          }),
        )}
      />,
    )

    fireEvent.click(screen.getByLabelText("3"))
    fireEvent.click(screen.getByRole("button", { name: en.play.submit }))

    await waitFor(() => expect(answer).toHaveBeenCalledTimes(1))
    expect(answer.mock.calls[0][1]).toBe("01M9N8WE8EKF4M1SA5CQ141N9E")
    expect(answer.mock.calls[0][2]).toBe("q1")
    expect(answer.mock.calls[0][3]).toEqual({ selectedOptionId: "opt-2" })
    expect(await screen.findByText(en.play.correct)).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: en.play.next }))
    expect(screen.getByText("The sky is blue.")).toBeTruthy()
  })

  it("returns to the contest result after the final answer", async () => {
    answer.mockReset()
    answer.mockResolvedValue({
      ok: true,
      data: { isCorrect: false, score: 0, currentQuestionIndex: 1, totalQuestions: 1, isFinished: true, nextQuestion: null },
    })

    render(
      <ContestPlayer
        {...props}
        initial={session(
          served({
            questionId: "q1",
            questionType: "MCQ",
            questionTextEn: "What is x?",
            total: 1,
            content: { options: [{ id: "opt-1", text: "2" }] },
          }),
          1,
        )}
      />,
    )

    fireEvent.click(screen.getByLabelText("2"))
    fireEvent.click(screen.getByRole("button", { name: en.play.submit }))

    expect(await screen.findByRole("link", { name: en.contests.viewResult })).toBeTruthy()
    expect(screen.getByText("0 of 1 correct")).toBeTruthy()
    expect(screen.getByRole("link", { name: en.contests.viewResult }).getAttribute("href")).toBe(props.contestHref)
  })

  it("shows the time-up state when the API reports an expired attempt", async () => {
    answer.mockReset()
    answer.mockResolvedValue({ ok: false, code: "time-up", message: en.contests.timeUpDesc })

    render(
      <ContestPlayer
        {...props}
        initial={session(served({ questionId: "q1", questionType: "TRUE_FALSE", questionTextEn: "The sky is blue." }))}
      />,
    )

    fireEvent.click(screen.getByLabelText(en.play.true))
    fireEvent.click(screen.getByRole("button", { name: en.play.submit }))

    expect(await screen.findByText(en.contests.timeUp)).toBeTruthy()
    expect(screen.getByRole("link", { name: en.contests.backToContest }).getAttribute("href")).toBe(props.contestHref)
  })
})
