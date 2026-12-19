import { describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import en from "@/i18n/en"
import type { AnswerActionResult, PlaySnapshot, ServedQuestion } from "./types"
import { QuizPlayer } from "./QuizPlayer"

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

function snapshot(question: ServedQuestion, total = 2): PlaySnapshot {
  return {
    sessionId: "sess-1",
    status: "active",
    packageTitle: "Algebra Starter Pack",
    currentIndex: 0,
    total,
    score: 0,
    answeredCount: 0,
    correctCount: 0,
    elapsedSeconds: 0,
    remainingSeconds: 900,
    currentQuestion: question,
  }
}

const props = {
  locale: "en" as const,
  labels: en.play,
  learnHref: "/en/learn",
  homeHref: "/en",
}

describe("QuizPlayer", () => {
  it("submits the API's MCQ shape, shows feedback and advances", async () => {
    const first = served({
      questionId: "q1",
      questionType: "MCQ",
      questionTextEn: "What is x?",
      content: { options: [{ id: "opt-1", text: "2" }, { id: "opt-2", text: "3" }] },
    })
    const second = served({
      questionId: "q2",
      questionType: "TRUE_FALSE",
      questionTextEn: "The sky is blue.",
      index: 1,
      content: {},
    })
    const answerAction = vi.fn<(locale: string, sessionId: string, questionId: string, answer: unknown) => Promise<AnswerActionResult>>(
      async () => ({
        ok: true,
        data: {
          result: { isCorrect: true, late: false, scoreEarned: 10, xpEarned: 10, explanationEn: "2x = 6", explanationKh: null },
          score: 10,
          completed: false,
          nextQuestion: second,
          currentIndex: 1,
          total: 2,
        },
      }),
    )

    render(<QuizPlayer {...props} initial={snapshot(first)} answerAction={answerAction} />)

    fireEvent.click(screen.getByLabelText("3"))
    fireEvent.click(screen.getByRole("button", { name: en.play.submit }))

    await waitFor(() => expect(answerAction).toHaveBeenCalledTimes(1))
    expect(answerAction.mock.calls[0][0]).toBe("en")
    expect(answerAction.mock.calls[0][1]).toBe("sess-1")
    expect(answerAction.mock.calls[0][2]).toBe("q1")
    expect(answerAction.mock.calls[0][3]).toEqual({ selectedOptionId: "opt-2" })

    expect(await screen.findByText(en.play.correct)).toBeTruthy()
    expect(screen.getByText(/2x = 6/)).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: en.play.next }))
    expect(screen.getByText("The sky is blue.")).toBeTruthy()
    expect(screen.getByRole("button", { name: en.play.submit })).toBeTruthy()
  })

  it("shows the post-game review after the last answer", async () => {
    const only = served({
      questionId: "q1",
      questionType: "MCQ",
      questionTextEn: "What is x?",
      total: 1,
      content: { options: [{ id: "opt-1", text: "2" }, { id: "opt-2", text: "3" }] },
    })
    const answerAction = vi.fn(
      async (): Promise<AnswerActionResult> => ({
        ok: true,
        data: {
          result: { isCorrect: true, late: false, scoreEarned: 10, xpEarned: 10, explanationEn: "2x = 6", explanationKh: null },
          score: 10,
          completed: true,
          summary: {
            status: "completed",
            score: 10,
            correctCount: 1,
            totalQuestions: 1,
            bankedXp: 10,
            bankedScore: 10,
            review: [
              {
                index: 0,
                questionId: "q1",
                questionType: "MCQ",
                questionTextEn: "What is x?",
                questionTextKh: "តើ x ជាអ្វី?",
                imageUrl: null,
                content: { options: [{ id: "opt-2", text: "3" }] },
                timeLimitSeconds: 30,
                isCorrect: true,
                late: false,
                scoreEarned: 10,
                xpEarned: 10,
                userAnswer: { selectedOptionId: "opt-2" },
                correctAnswer: { selectedOptionId: "opt-2" },
                explanationEn: "2x = 6",
                explanationKh: null,
              },
            ],
          },
        },
      }),
    )

    render(<QuizPlayer {...props} initial={snapshot(only, 1)} answerAction={answerAction} />)

    fireEvent.click(screen.getByLabelText("3"))
    fireEvent.click(screen.getByRole("button", { name: en.play.submit }))
    fireEvent.click(await screen.findByRole("button", { name: en.play.finish }))

    expect(screen.getByText(en.play.completedTitle)).toBeTruthy()
    expect(screen.getByText(`${en.play.yourAnswer}: 3`)).toBeTruthy()
    expect(screen.getByText(/2x = 6/)).toBeTruthy()
    expect(screen.getByRole("link", { name: en.play.backToLearn }).getAttribute("href")).toBe("/en/learn")
  })

  it("reports an inline error without losing the question", async () => {
    const only = served({
      questionId: "q1",
      questionType: "TRUE_FALSE",
      questionTextEn: "The sky is blue.",
      total: 1,
    })
    const answerAction = vi.fn(async (): Promise<AnswerActionResult> => ({ ok: false, message: "You're offline." }))

    render(<QuizPlayer {...props} initial={snapshot(only, 1)} answerAction={answerAction} />)
    fireEvent.click(screen.getByLabelText(en.play.true))
    fireEvent.click(screen.getByRole("button", { name: en.play.submit }))

    expect(await screen.findByText("You're offline.")).toBeTruthy()
    expect(screen.getByText("The sky is blue.")).toBeTruthy()
  })

  it("blocks submission until every part is answered", () => {
    const only = served({ questionId: "q1", questionType: "MULTI_SELECT", total: 1 })
    const answerAction = vi.fn()

    render(<QuizPlayer {...props} initial={snapshot(only, 1)} answerAction={answerAction} />)
    fireEvent.click(screen.getByRole("button", { name: en.play.submit }))

    expect(screen.getByText(en.play.answerRequired)).toBeTruthy()
    expect(answerAction).not.toHaveBeenCalled()
  })

  it("plays a matching question made in the dashboard, formulas and all", async () => {
    const question = served({
      questionId: "q1",
      questionType: "MATCHING",
      questionTextEn: '<p>Match <strong>these</strong><script>alert(1)</script><img src="x" onerror="alert(1)"></p>',
      content: {
        leftSide: [{ id: "l1", textEn: "Water" }, { id: "l2", textEn: "Half" }],
        rightSide: [{ id: "r1", textEn: "\\(\\frac{1}{2}\\)" }, { id: "r2", textEn: "<p>H<sub>2</sub>O</p>" }],
      },
    })
    const answerAction = vi.fn(async (): Promise<AnswerActionResult> => ({ ok: false, message: "stop here" }))
    const { container } = render(<QuizPlayer {...props} initial={snapshot(question)} answerAction={answerAction} />)

    expect(screen.getByText("these").tagName).toBe("STRONG")
    expect(container.querySelector("script, img")).toBeNull()
    await waitFor(() => expect(container.querySelectorAll(".katex")).toHaveLength(2))

    const [water, half] = screen.getAllByRole("group")
    expect(within(water).getAllByRole("radio")[1].closest("label")?.textContent).toBe("H2O")
    fireEvent.click(within(water).getAllByRole("radio")[1])
    fireEvent.click(within(half).getAllByRole("radio")[0])
    fireEvent.click(screen.getByRole("button", { name: en.play.submit }))
    await screen.findByText("stop here")
    expect(answerAction).toHaveBeenCalledWith("en", "sess-1", "q1", {
      pairs: [
        { leftId: "l1", rightId: "r2" },
        { leftId: "l2", rightId: "r1" },
      ],
    })
  })
})
