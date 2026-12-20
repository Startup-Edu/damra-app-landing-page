import { describe, expect, it } from "vitest"
import { buildAnswer, initialDraft } from "@/features/play/answers"
import { QUESTION_TYPES } from "@/features/play/types"
import { SAMPLES, isSampleCorrect } from "./samples"

const sample = (type: string) => SAMPLES.find((s) => s.question.questionType === type)!
const answer = (type: string, draft: object) => {
  const s = sample(type)
  return isSampleCorrect(s, buildAnswer(s.question, { ...initialDraft(s.question), ...draft }))
}

describe("landing page samples", () => {
  it("has one question of each type", () => {
    expect(SAMPLES.map((s) => s.question.questionType).sort()).toEqual([...QUESTION_TYPES].sort())
    expect(SAMPLES.every((s) => s.question.total === SAMPLES.length)).toBe(true)
  })

  it("accepts right answers and refuses wrong ones", () => {
    expect(answer("MCQ", { optionId: "b" })).toBe(true)
    expect(answer("MCQ", { optionId: "a" })).toBe(false)
    expect(answer("ORDER", { order: ["cm", "m", "km"] })).toBe(true)
    expect(answer("ORDER", {})).toBe(false) // as first shown
    expect(answer("TRUE_FALSE", { bool: true })).toBe(true)
    expect(answer("TRUE_FALSE", { bool: false })).toBe(false)
    expect(answer("MATCHING", { pairs: { th: "bangkok", kh: "phnom-penh", jp: "tokyo" } })).toBe(true)
    expect(answer("MATCHING", { pairs: { th: "tokyo", kh: "phnom-penh", jp: "bangkok" } })).toBe(false)
  })

  it("ignores picking order and spaces, and accepts Khmer digits", () => {
    expect(answer("MULTI_SELECT", { optionIds: ["7", "2"] })).toBe(true)
    expect(answer("MULTI_SELECT", { optionIds: ["2", "4", "7"] })).toBe(false)
    expect(answer("FILL_BLANK", { blanks: { b1: " 3 " } })).toBe(true)
    expect(answer("FILL_BLANK", { blanks: { b1: "៣" } })).toBe(true)
    expect(answer("FILL_BLANK", { blanks: { b1: "4" } })).toBe(false)
  })
})
