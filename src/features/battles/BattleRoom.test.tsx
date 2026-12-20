import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen } from "@testing-library/react"
import en from "@/i18n/en"
import type { ServedQuestion } from "@/features/play/types"
import { focusManager } from "@tanstack/react-query"
import { LiveQueries } from "@/lib/live"
import { BattleRoom, mergeBattle, type BattleRoomProps } from "./BattleRoom"
import type { BattlePlayer, BattleState } from "./types"

const question = (index: number): ServedQuestion => ({
  questionId: `q${index}`,
  questionType: "TRUE_FALSE",
  scenarioEn: null,
  scenarioKh: null,
  questionTextEn: `Text of question ${index + 1}`,
  questionTextKh: "",
  imageUrl: null,
  content: {},
  timeLimitSeconds: null,
  index,
  total: 2,
})
const player = (over: Partial<BattlePlayer>): BattlePlayer => ({
  userId: "me",
  name: "Dara",
  avatarUrl: null,
  isMe: true,
  isHost: true,
  score: 0,
  answeredCount: 0,
  correctCount: 0,
  rank: null,
  timeTakenSeconds: null,
  finishedAt: null,
  ...over,
})
const friend = player({ userId: "friend", name: "Bopha", isMe: false, isHost: false })
const state = (over: Partial<BattleState> = {}): BattleState => ({
  battleId: "b1",
  roomCode: "ABC234",
  status: "IN_PROGRESS",
  subject: { nameEn: "Math", nameKh: "គណិត" },
  categoryId: "c1",
  packageId: null,
  isHost: true,
  maxParticipants: 2,
  winnerUserId: null,
  isDraw: false,
  prizeCoins: null,
  remainingSeconds: 90,
  myScore: 0,
  myFinished: false,
  currentQuestionIndex: 0,
  totalQuestions: 2,
  currentQuestion: question(0),
  participants: [player({}), friend],
  ...over,
})

/** What the server says the next time the room asks. */
let news: BattleState | null
const answerAction = vi.fn<BattleRoomProps["answerAction"]>()
const show = (initial: BattleState) =>
  render(
    <BattleRoom
      locale="en"
      initial={initial}
      labels={en.battles}
      playLabels={en.play}
      startAction={vi.fn()}
      giveUpAction={vi.fn()}
      answerAction={answerAction}
      leaveAction={vi.fn()}
      againAction={vi.fn()}
    />,
    { wrapper: LiveQueries },
  )
const poll = () => act(() => vi.advanceTimersByTimeAsync(2100))
const answerTrue = async () => {
  fireEvent.click(screen.getByLabelText(en.play.true))
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: en.play.submit }))
    await vi.advanceTimersByTimeAsync(1)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  news = null
  vi.stubGlobal("fetch", vi.fn(async () => (news ? Response.json(news) : new Response("", { status: 503 }))))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  answerAction.mockReset()
})

describe("mergeBattle", () => {
  it("drops news from before the last answer", () => {
    const now = state({ currentQuestionIndex: 1 })
    expect(mergeBattle(now, state({ currentQuestionIndex: 0 }))).toBe(now)
    expect(mergeBattle(now, state({ currentQuestionIndex: 1, myScore: 5 })).myScore).toBe(5)
  })

  it("keeps the first photo link of each player, and shows a newcomer's", () => {
    const prev = state({ participants: [player({ avatarUrl: "me?1" })] })
    const next = mergeBattle(prev, state({ participants: [player({ avatarUrl: "me?2", score: 3 }), { ...friend, avatarUrl: "friend?1" }] }))
    expect(next.participants.map((p) => [p.avatarUrl, p.score])).toEqual([["me?1", 3], ["friend?1", 0]])
  })
})

describe("BattleRoom", () => {
  it("lets the host start only once a friend is in, and moves on when the battle begins", async () => {
    show(state({ status: "WAITING", currentQuestion: null, participants: [player({})] }))
    expect(screen.getByRole("button", { name: en.battles.start })).toHaveProperty("disabled", true)
    news = state({ status: "WAITING", currentQuestion: null })
    await poll()
    expect(screen.getByText("Bopha")).toBeTruthy()
    expect(screen.getByRole("button", { name: en.battles.start })).toHaveProperty("disabled", false)
    news = state()
    await poll()
    expect(screen.getByText("Text of question 1")).toBeTruthy()
  })

  it("shows the next question at once and ignores news from before the answer", async () => {
    show(state())
    answerAction.mockResolvedValue({
      ok: true,
      answer: { isCorrect: true, scoreEarned: 10, myScore: 10, isFinished: false, currentQuestionIndex: 1, nextQuestion: question(1) },
    })
    await answerTrue()
    expect(screen.getByText("Text of question 2")).toBeTruthy()
    expect(screen.getByText("Question 1: correct, +10 points")).toBeTruthy()
    news = state() // sent before the answer was counted
    await poll()
    expect(screen.getByText("Text of question 2")).toBeTruthy()
  })

  it("catches up when an answer was already stored, then waits for the others", async () => {
    show(state({ currentQuestionIndex: 1, currentQuestion: question(1) }))
    answerAction.mockResolvedValue({ ok: true, battle: state({ currentQuestionIndex: 2, currentQuestion: null, myFinished: true }) })
    await answerTrue()
    expect(screen.getByText(en.battles.finished)).toBeTruthy()
  })

  it("doesn't ask while the tab is hidden, and asks at once when the player is back", async () => {
    show(state())
    act(() => focusManager.setFocused(false))
    await poll()
    await poll()
    expect(fetch).not.toHaveBeenCalled()
    await act(async () => focusManager.setFocused(true))
    expect(fetch).toHaveBeenCalledTimes(1)
    focusManager.setFocused(undefined)
  })

  it("says when the connection is lost, and stops asking once the battle is over", async () => {
    show(state())
    await poll()
    expect(screen.getByText(en.battles.connection)).toBeTruthy()
    news = state({ status: "COMPLETED", winnerUserId: "me", prizeCoins: 30, participants: [player({ rank: 1, score: 20 }), { ...friend, rank: 2 }] })
    await poll()
    expect(screen.getByText(en.battles.won)).toBeTruthy()
    expect(screen.getByText("You earned 30 coins.")).toBeTruthy()
    const asked = vi.mocked(fetch).mock.calls.length
    await poll()
    await poll()
    expect(vi.mocked(fetch).mock.calls.length).toBe(asked)
  })
})
