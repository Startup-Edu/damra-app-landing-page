import type { ContestSummary } from "./types"

export type ContestPhase = "live" | "joined" | "full" | "upcoming" | "ended" | "cancelled"

export type ContestAction = "join" | "start" | "continue" | "viewResult" | "viewDetails" | "full" | "closed"

export type ContestCardState = Pick<
  ContestSummary,
  "status" | "joined" | "myStatus" | "maxParticipants" | "participantCount"
> & {
  canJoin?: boolean
}

export function contestIsFull(contest: Pick<ContestSummary, "maxParticipants" | "participantCount">): boolean {
  return contest.maxParticipants !== null && (contest.participantCount ?? 0) >= contest.maxParticipants
}

/** What the card badge should say. A live contest is never shown as upcoming. */
export function contestPhase(contest: ContestCardState): ContestPhase {
  if (contest.status === "CANCELLED") return "cancelled"
  if (contest.status === "ENDED" || contest.status === "SETTLED") return "ended"
  if (contest.status === "LIVE") return "live"
  if (contest.joined) return "joined"
  if (contestIsFull(contest)) return "full"
  return "upcoming"
}

/** The primary call to action. Joinability comes from the API, not the clock alone. */
export function contestAction(contest: ContestCardState): ContestAction {
  if (contest.status === "CANCELLED") return "closed"
  if (contest.status === "ENDED" || contest.status === "SETTLED") return contest.joined ? "viewResult" : "viewDetails"
  if (contest.joined) {
    if (contest.status !== "LIVE") return "viewDetails"
    if (contest.myStatus === "COMPLETED") return "viewResult"
    return contest.myStatus === "IN_PROGRESS" ? "continue" : "start"
  }
  if (contestIsFull(contest)) return "full"
  if (contest.canJoin ?? contest.status === "LIVE") return "join"
  return "viewDetails"
}

/** Finished attempts have a meaningful result screen; everything else goes to detail. */
export function contestResultAvailable(contest: Pick<ContestSummary, "status" | "joined" | "myStatus">): boolean {
  if (!contest.joined) return false
  return contest.status === "ENDED" || contest.status === "SETTLED" || contest.myStatus === "COMPLETED"
}
