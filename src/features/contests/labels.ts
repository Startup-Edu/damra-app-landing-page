import { format } from "@/i18n/config"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { formatApiDate, formatNumber } from "@/lib/display"
import {
  contestAction,
  contestPhase,
  contestResultAvailable,
  type ContestAction,
  type ContestCardState,
  type ContestPhase,
} from "./status"

type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info"

/** Badge text/tone for a contest. Live is always labelled, never "Coming soon". */
export function contestBadge(
  contest: ContestCardState & { startDate: string },
  t: Dictionary,
  locale: Locale,
): { text: string; tone: Tone } {
  const phase = contestPhase(contest)
  return {
    text: badgeText(phase, contest, t, locale),
    tone: badgeTone(phase),
  }
}

function badgeText(phase: ContestPhase, contest: { startDate: string }, t: Dictionary, locale: Locale): string {
  switch (phase) {
    case "live":
      return t.contests.liveNow
    case "joined":
      return t.contests.joined
    case "full":
      return t.contests.full
    case "ended":
      return t.contests.ended
    case "cancelled":
      return t.contests.cancelled
    case "upcoming":
      return format(t.contests.starts, { date: formatApiDate(contest.startDate, locale) })
  }
}

function badgeTone(phase: ContestPhase): Tone {
  switch (phase) {
    case "live":
      return "danger"
    case "joined":
      return "success"
    case "full":
      return "warning"
    case "upcoming":
      return "info"
    default:
      return "neutral"
  }
}

/** Button label for the primary contest action. */
export function contestActionLabel(
  action: ContestAction,
  contest: { entryFeeCoins: number },
  t: Dictionary,
  locale: Locale,
): string {
  switch (action) {
    case "join":
      return contest.entryFeeCoins > 0
        ? format(t.contests.joinFor, { coins: formatNumber(contest.entryFeeCoins, locale) })
        : t.contests.join
    case "start":
      return t.contests.start
    case "continue":
      return t.contests.continue
    case "viewResult":
      return t.contests.viewResult
    case "viewDetails":
      return t.contests.viewDetails
    case "full":
      return t.contests.full
    case "closed":
      return t.contests.closed
  }
}

export function contestHref(locale: Locale, contestId: string): string {
  return `/${locale}/contests/${contestId}`
}

export { contestAction, contestResultAvailable }

export function contestActionHref(
  locale: Locale,
  contest: { contestId: string },
  action: ContestAction,
): string {
  if (action === "start" || action === "continue") return `/${locale}/contests/${contest.contestId}/play`
  return contestHref(locale, contest.contestId)
}
