import { describe, expect, it } from "vitest"
import { contestAction, contestPhase, contestResultAvailable } from "./status"
import type { ContestSummary } from "./types"

const contest = (overrides: Partial<ContestSummary> = {}): ContestSummary => ({
  contestId: "01M9N8WE8EKF4M1SA5CQ141N9E",
  title: "December Challenge",
  description: null,
  status: "SCHEDULED",
  thumbnailUrl: null,
  startDate: "12-12-2026",
  endDate: "19-12-2026",
  startAt: "2026-12-12T01:30:00.000Z",
  endAt: "2026-12-19T10:00:00.000Z",
  timeLimitMinutes: 30,
  questionsCount: 10,
  entryFeeCoins: 10,
  totalPrizeCoins: 1000,
  prizeDistribution: [],
  maxParticipants: null,
  joined: false,
  myStatus: null,
  ...overrides,
})

describe("contestPhase", () => {
  it("marks a live contest as live, never upcoming", () => {
    expect(contestPhase(contest({ status: "LIVE" }))).toBe("live")
  })

  it("distinguishes upcoming, joined, full, ended and cancelled", () => {
    expect(contestPhase(contest())).toBe("upcoming")
    expect(contestPhase(contest({ joined: true }))).toBe("joined")
    expect(contestPhase(contest({ maxParticipants: 2, participantCount: 2 }))).toBe("full")
    expect(contestPhase(contest({ status: "ENDED" }))).toBe("ended")
    expect(contestPhase(contest({ status: "CANCELLED" }))).toBe("cancelled")
  })
})

describe("contestAction", () => {
  it("joins a live contest that is open", () => {
    expect(contestAction(contest({ status: "LIVE", canJoin: true }))).toBe("join")
  })

  it("never offers a second join", () => {
    expect(contestAction(contest({ status: "LIVE", joined: true, myStatus: "JOINED" }))).toBe("start")
    expect(contestAction(contest({ status: "LIVE", joined: true, myStatus: "IN_PROGRESS" }))).toBe("continue")
    expect(contestAction(contest({ status: "LIVE", joined: true, myStatus: "COMPLETED" }))).toBe("viewResult")
  })

  it("shows results after the contest ends", () => {
    expect(contestAction(contest({ status: "ENDED", joined: true }))).toBe("viewResult")
    expect(contestAction(contest({ status: "ENDED", joined: false }))).toBe("viewDetails")
    expect(contestResultAvailable(contest({ status: "ENDED", joined: true }))).toBe(true)
  })

  it("only exposes a result once the attempt is finished", () => {
    expect(contestResultAvailable(contest({ status: "SCHEDULED", joined: true }))).toBe(false)
    expect(contestResultAvailable(contest({ status: "LIVE", joined: true, myStatus: "JOINED" }))).toBe(false)
    expect(contestResultAvailable(contest({ status: "LIVE", joined: true, myStatus: "IN_PROGRESS" }))).toBe(false)
    expect(contestResultAvailable(contest({ status: "LIVE", joined: true, myStatus: "COMPLETED" }))).toBe(true)
    expect(contestResultAvailable(contest({ status: "SETTLED", joined: true, myStatus: "COMPLETED" }))).toBe(true)
    expect(contestResultAvailable(contest({ status: "ENDED", joined: false }))).toBe(false)
  })

  it("does not join a full or closed contest", () => {
    expect(contestAction(contest({ status: "LIVE", maxParticipants: 1, participantCount: 1 }))).toBe("full")
    expect(contestAction(contest({ status: "CANCELLED" }))).toBe("closed")
  })
})
