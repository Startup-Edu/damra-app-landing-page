import { describe, expect, it } from "vitest"
import km from "./km"
import en from "./en"
import { format, negotiateLocale, pick } from "./config"

function keys(o: object, prefix = ""): string[] {
  return Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]))
}

describe("dictionaries", () => {
  it("have the same keys and no empty strings", () => {
    expect(keys(en).sort()).toEqual(keys(km).sort())
    for (const d of [km, en]) for (const k of keys(d)) expect(k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], d)).not.toBe("")
  })

  it("keep placeholders in both languages", () => {
    expect(km.auth.verifyDesc).toContain("{email}")
    expect(en.auth.verifyDesc).toContain("{email}")
    expect(format(en.home.greeting, { name: "Dara" })).toBe("Hello, Dara")
  })
})

describe("locale helpers", () => {
  it("negotiates from cookie, then Accept-Language, then Khmer", () => {
    expect(negotiateLocale("en", "km-KH")).toBe("en")
    expect(negotiateLocale(undefined, "en-US,en;q=0.9")).toBe("en")
    expect(negotiateLocale(undefined, "km-KH,km;q=0.9,en;q=0.8")).toBe("km")
    expect(negotiateLocale(undefined, "fr-FR")).toBe("km")
    expect(negotiateLocale("xx", null)).toBe("km")
  })

  it("picks bilingual API content with a fallback", () => {
    expect(pick({ nameEn: "Math", nameKh: "គណិតវិទ្យា" }, "name", "km")).toBe("គណិតវិទ្យា")
    expect(pick({ nameEn: "Math", nameKh: "" }, "name", "km")).toBe("Math")
    expect(pick({ title_en: "Level 1", title_kh: "កម្រិត ១" }, "title", "en")).toBe("Level 1")
    expect(pick(null, "name", "en")).toBe("")
  })
})
