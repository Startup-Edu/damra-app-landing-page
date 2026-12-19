import { describe, expect, it } from "vitest"
import { formatApiDate, formatNumber, itemText, localizedText } from "./display"

describe("formatApiDate", () => {
  it("parses the API's DD-MM-YYYY calendar dates", () => {
    expect(formatApiDate("12-12-2026", "en")).toBe("Dec 12, 2026")
    expect(formatApiDate("01-07-2026", "en")).toBe("Jul 1, 2026")
  })

  it("parses ISO timestamps, with an optional time", () => {
    expect(formatApiDate("2026-07-18T12:00:00.000Z", "en")).toBe("Jul 18, 2026")
    expect(formatApiDate("2026-07-18T12:00:00.000Z", "en", true)).toMatch(/Jul 18, 2026/)
  })

  it("returns a dash for empty input and the raw value when unparseable", () => {
    expect(formatApiDate(null, "en")).toBe("—")
    expect(formatApiDate("not-a-date", "en")).toBe("not-a-date")
  })

  it("localizes to Khmer", () => {
    const formatted = formatApiDate("12-12-2026", "km")
    expect(formatted).not.toBe("—")
    expect(formatted.length).toBeGreaterThan(0)
  })
})

describe("formatNumber", () => {
  it("groups thousands in English", () => {
    expect(formatNumber(1234567, "en")).toBe("1,234,567")
  })
})

describe("localizedText and itemText", () => {
  it("prefers the active language and falls back to the other", () => {
    expect(localizedText("km", "Math", "គណិតវិទ្យា")).toBe("គណិតវិទ្យា")
    expect(localizedText("km", "Math", "")).toBe("Math")
    expect(localizedText("en", "Math", "គណិតវិទ្យា")).toBe("Math")
    expect(localizedText("en", null, null)).toBe("")
  })

  it("reads seed content's `text` and bilingual `textEn`/`textKh`", () => {
    expect(itemText({ id: "1", text: "Three" }, "en")).toBe("Three")
    expect(itemText({ id: "2", textEn: "Two", textKh: "ពីរ" }, "km")).toBe("ពីរ")
  })
})
