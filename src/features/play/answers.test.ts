import { describe, expect, it } from "vitest"
import type { QuestionContent, QuestionType, ServedQuestion } from "./types"
import {
  blankIds,
  buildAnswer,
  describeAnswer,
  formatCountdown,
  initialDraft,
  isQuestionType,
  moveItem,
  toggleId,
} from "./answers"

function question(type: QuestionType, content: QuestionContent): ServedQuestion {
  return {
    questionId: "q1",
    questionType: type,
    scenarioEn: null,
    scenarioKh: null,
    questionTextEn: "Question?",
    questionTextKh: "សំណួរ?",
    imageUrl: null,
    content,
    timeLimitSeconds: 30,
    index: 0,
    total: 5,
  }
}

const labels = { trueLabel: "True", falseLabel: "False" }

describe("answer builders match grading.schema.ts exactly", () => {
  it("MCQ submits { selectedOptionId }, never a bare string", () => {
    const q = question("MCQ", { options: [{ id: "opt-1", text: "2" }, { id: "opt-2", text: "3" }] })
    const draft = initialDraft(q)
    expect(buildAnswer(q, draft)).toBeNull()
    draft.optionId = "opt-2"
    expect(buildAnswer(q, draft)).toEqual({ selectedOptionId: "opt-2" })
  })

  it("TRUE_FALSE submits { answer: boolean }", () => {
    const q = question("TRUE_FALSE", {})
    const draft = initialDraft(q)
    expect(buildAnswer(q, draft)).toBeNull()
    draft.bool = false
    expect(buildAnswer(q, draft)).toEqual({ answer: false })
  })

  it("MULTI_SELECT submits { selectedOptionIds } and needs at least one", () => {
    const q = question("MULTI_SELECT", { options: [{ id: "p1", text: "2" }, { id: "p2", text: "3" }] })
    const draft = initialDraft(q)
    expect(buildAnswer(q, draft)).toBeNull()
    draft.optionIds = ["p1", "p2"]
    expect(buildAnswer(q, draft)).toEqual({ selectedOptionIds: ["p1", "p2"] })
  })

  it("FILL_BLANK submits one trimmed { id, value } per blank", () => {
    const q = question("FILL_BLANK", { blanksCount: 2 })
    expect(blankIds(q.content)).toEqual(["b1", "b2"])
    const draft = initialDraft(q)
    draft.blanks.b1 = "  5 "
    expect(buildAnswer(q, draft)).toBeNull()
    draft.blanks.b2 = "x"
    expect(buildAnswer(q, draft)).toEqual({
      blanks: [
        { id: "b1", value: "5" },
        { id: "b2", value: "x" },
      ],
    })
  })

  it("ORDER submits { orderedIds } in the player's order", () => {
    const q = question("ORDER", { items: [{ id: "a", text: "1" }, { id: "b", text: "2" }] })
    const draft = initialDraft(q)
    expect(draft.order).toEqual(["a", "b"])
    draft.order = moveItem(draft.order, 1, -1)
    expect(buildAnswer(q, draft)).toEqual({ orderedIds: ["b", "a"] })
  })

  it("MATCHING submits { pairs } for every left item", () => {
    const q = question("MATCHING", {
      leftItems: [{ id: "l1", text: "Circle" }],
      rightItems: [{ id: "r1", text: "πr²" }],
    })
    const draft = initialDraft(q)
    expect(buildAnswer(q, draft)).toBeNull()
    draft.pairs.l1 = "r1"
    expect(buildAnswer(q, draft)).toEqual({ pairs: [{ leftId: "l1", rightId: "r1" }] })
  })
})

describe("answer helpers", () => {
  it("toggles ids in and out", () => {
    expect(toggleId(["a"], "b")).toEqual(["a", "b"])
    expect(toggleId(["a", "b"], "a")).toEqual(["b"])
  })

  it("moves items only within bounds", () => {
    expect(moveItem(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"])
    expect(moveItem(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"])
    expect(moveItem(["a", "b", "c"], 2, 1)).toEqual(["a", "b", "c"])
  })

  it("formats the countdown as mm:ss", () => {
    expect(formatCountdown(125)).toBe("02:05")
    expect(formatCountdown(0)).toBe("00:00")
    expect(formatCountdown(-4)).toBe("00:00")
  })

  it("guards question types", () => {
    expect(isQuestionType("MCQ")).toBe(true)
    expect(isQuestionType("ESSAY")).toBe(false)
  })
})

describe("describeAnswer for the review", () => {
  it("renders every type in the player's language", () => {
    expect(
      describeAnswer("MCQ", { options: [{ id: "o1", textEn: "Two", textKh: "ពីរ" }] }, { selectedOptionId: "o1" }, "km", labels),
    ).toBe("ពីរ")
    expect(describeAnswer("TRUE_FALSE", {}, { answer: true }, "en", labels)).toBe("True")
    expect(
      describeAnswer("MULTI_SELECT", { options: [{ id: "a", text: "2" }, { id: "b", text: "3" }] }, { selectedOptionIds: ["a", "b"] }, "en", labels),
    ).toBe("2, 3")
    expect(
      describeAnswer(
        "FILL_BLANK",
        {},
        { blanks: [{ id: "b1", value: "5" }, { id: "b2", acceptedAnswers: ["x", "X"] }] },
        "en",
        labels,
      ),
    ).toBe("5 · x / X")
    expect(
      describeAnswer("ORDER", { items: [{ id: "a", text: "2" }, { id: "b", text: "5" }] }, { orderedIds: ["a", "b"] }, "en", labels),
    ).toBe("2 → 5")
    expect(
      describeAnswer(
        "MATCHING",
        { leftItems: [{ id: "l1", text: "Circle" }], rightItems: [{ id: "r1", text: "πr²" }] },
        { pairs: [{ leftId: "l1", rightId: "r1" }] },
        "en",
        labels,
      ),
    ).toBe("Circle → πr²")
  })

  it("reads the dashboard's names and joins formatted answers safely", () => {
    expect(
      describeAnswer(
        "MATCHING",
        { leftSide: [{ id: "l1", textEn: "x < 5" }], rightSide: [{ id: "r1", textEn: "<p>H<sub>2</sub></p>" }] },
        { pairs: [{ leftId: "l1", rightId: "r1" }] },
        "en",
        labels,
      ),
    ).toBe("x &lt; 5 → <p>H<sub>2</sub></p>")
  })

  it("returns a dash for empty or unknown answers", () => {
    expect(describeAnswer("MCQ", {}, null, "en", labels)).toBe("—")
    expect(describeAnswer("MCQ", {}, { selectedOptionId: "" }, "en", labels)).toBe("—")
  })
})
