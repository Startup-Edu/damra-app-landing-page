import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import en from "@/i18n/en"
import type { FeaturedBattle } from "./types"
import { FeaturedContestCard } from "./FeaturedContestCard"

const contest = (overrides: Partial<FeaturedBattle> = {}): FeaturedBattle => ({
  contestId: "01M9N8WE8EKF4M1SA5CQ141N9E",
  title: "December Challenge",
  entryFeeCoins: 10,
  prizePoolCoins: 1000,
  endsAt: "19-12-2026",
  status: "LIVE",
  startDate: "12-12-2026",
  endDate: "19-12-2026",
  startAt: "2026-12-12T01:30:00.000Z",
  endAt: "2026-12-19T10:00:00.000Z",
  canJoin: true,
  joined: false,
  myStatus: null,
  participantCount: 12,
  maxParticipants: null,
  secondsUntilStart: 0,
  ...overrides,
})

describe("FeaturedContestCard", () => {
  it("labels a live contest Live now", () => {
    render(<FeaturedContestCard contest={contest()} locale="en" t={en} />)
    expect(screen.getByText(en.contests.liveNow)).toBeTruthy()
    expect(screen.getByText(/^Ends Dec 19, 2026, 5:00\sPM$/)).toBeTruthy()
  })

  it("shows the start date for an upcoming contest", () => {
    render(<FeaturedContestCard contest={contest({ status: "SCHEDULED" })} locale="en" t={en} />)
    expect(screen.getByText(/^Starts Dec 12, 2026, 8:30\sAM$/)).toBeTruthy()
  })

  it("shows a full contest instead of offering a join", () => {
    render(<FeaturedContestCard contest={contest({ maxParticipants: 12 })} locale="en" t={en} />)
    expect(screen.getAllByText(en.contests.full).length).toBeGreaterThan(0)
  })
})
