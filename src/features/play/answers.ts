import type { Locale } from "@/i18n/config"
import { itemText } from "@/lib/display"
import { joinRichText } from "@/lib/rich-text"
import type { AnswerItem, QuestionContent, QuestionType, ServedQuestion } from "./types"

/** Local, per-question form state. Never sent as-is: buildAnswer maps it to the API's shape. */
export interface AnswerDraft {
  optionId?: string
  optionIds: string[]
  bool?: boolean
  blanks: Record<string, string>
  order: string[]
  /** left item id → right item id */
  pairs: Record<string, string>
}

export interface AnswerLabels {
  trueLabel: string
  falseLabel: string
}

export function isQuestionType(value: string): value is QuestionType {
  return value === "MCQ" || value === "MULTI_SELECT" || value === "MATCHING" || value === "TRUE_FALSE" || value === "FILL_BLANK" || value === "ORDER"
}

export function blankIds(content: QuestionContent): string[] {
  const count = Math.max(1, Number(content.blanksCount ?? 1))
  return Array.from({ length: count }, (_, i) => `b${i + 1}`)
}

export const leftItems = (content: QuestionContent) => content.leftItems ?? content.leftSide ?? []
export const rightItems = (content: QuestionContent) => content.rightItems ?? content.rightSide ?? []

export function initialDraft(question: ServedQuestion): AnswerDraft {
  const items = question.content.items ?? []
  return {
    optionId: undefined,
    optionIds: [],
    bool: undefined,
    blanks: Object.fromEntries(blankIds(question.content).map((id) => [id, ""])),
    order: items.map((item) => item.id),
    pairs: {},
  }
}

/** The exact per-type shape `grading.schema.ts` accepts; null until the answer is complete. */
export function buildAnswer(question: ServedQuestion, draft: AnswerDraft): unknown | null {
  switch (question.questionType) {
    case "MCQ":
      return draft.optionId ? { selectedOptionId: draft.optionId } : null
    case "MULTI_SELECT":
      return draft.optionIds.length > 0 ? { selectedOptionIds: draft.optionIds } : null
    case "TRUE_FALSE":
      return draft.bool === undefined ? null : { answer: draft.bool }
    case "FILL_BLANK": {
      const ids = blankIds(question.content)
      if (ids.some((id) => !draft.blanks[id]?.trim())) return null
      return { blanks: ids.map((id) => ({ id, value: draft.blanks[id].trim() })) }
    }
    case "ORDER": {
      const items = question.content.items ?? []
      if (items.length === 0 || draft.order.length !== items.length) return null
      return { orderedIds: draft.order }
    }
    case "MATCHING": {
      const left = leftItems(question.content)
      if (left.length === 0 || left.some((item) => !draft.pairs[item.id])) return null
      return { pairs: left.map((item) => ({ leftId: item.id, rightId: draft.pairs[item.id] })) }
    }
    default:
      return null
  }
}

export function toggleId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
}

export function moveItem(ids: string[], index: number, delta: -1 | 1): string[] {
  const next = [...ids]
  const target = index + delta
  if (index < 0 || index >= next.length || target < 0 || target >= next.length) return next
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

/** `125` → `02:05` (session countdown). */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

function itemById(items: AnswerItem[] | undefined, id: string): AnswerItem | undefined {
  return items?.find((item) => item.id === id)
}

function displayIds(ids: string[], items: AnswerItem[] | undefined, locale: Locale, separator: string): string {
  const texts = ids.map((id) => {
    const item = itemById(items, id)
    return item ? itemText(item, locale) : id
  })
  return joinRichText(texts, separator)
}

/**
 * Human-readable answer for the post-game review. Handles both a player's
 * submitted answer and the API's revealed `correctAnswer` (fill-blank accepted
 * answers, for example). The result is rich text: show it with <RichText>.
 */
export function describeAnswer(
  questionType: QuestionType,
  content: QuestionContent,
  answer: unknown,
  locale: Locale,
  labels: AnswerLabels,
): string {
  if (answer == null) return "—"
  const a = answer as Record<string, unknown>
  switch (questionType) {
    case "MCQ": {
      const id = String(a.selectedOptionId ?? "")
      const item = itemById(content.options, id)
      return item ? itemText(item, locale) : id || "—"
    }
    case "MULTI_SELECT": {
      const ids = Array.isArray(a.selectedOptionIds) ? a.selectedOptionIds.map(String) : []
      return ids.length ? displayIds(ids, content.options, locale, ", ") : "—"
    }
    case "TRUE_FALSE":
      return a.answer === true ? labels.trueLabel : a.answer === false ? labels.falseLabel : "—"
    case "FILL_BLANK": {
      const blanks = Array.isArray(a.blanks) ? (a.blanks as Array<Record<string, unknown>>) : []
      const values = blanks.map((blank) => {
        if (typeof blank.value === "string") return blank.value
        if (Array.isArray(blank.acceptedAnswers)) return blank.acceptedAnswers.map(String).join(" / ")
        return ""
      })
      return values.filter(Boolean).join(" · ") || "—"
    }
    case "ORDER": {
      const ids = Array.isArray(a.orderedIds) ? a.orderedIds.map(String) : []
      return ids.length ? displayIds(ids, content.items, locale, " → ") : "—"
    }
    case "MATCHING": {
      const pairs = Array.isArray(a.pairs) ? (a.pairs as Array<Record<string, unknown>>) : []
      const parts = pairs.map((pair) => {
        const left = displayIds([String(pair.leftId ?? "")], leftItems(content), locale, "")
        const right = displayIds([String(pair.rightId ?? "")], rightItems(content), locale, "")
        return joinRichText([left, right], " → ")
      })
      return joinRichText(parts, ", ") || "—"
    }
    default:
      return "—"
  }
}
