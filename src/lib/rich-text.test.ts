import { describe, expect, it } from "vitest"
import { isFormatted, isHtml, joinRichText, parseRichText, plainText } from "./rich-text"

describe("reading", () => {
  it("leaves plain text alone", () => {
    for (const plain of ["2 < 5 & 5 > 2", "if a <b then c>d", "២ + ២"]) {
      expect(isHtml(plain)).toBe(false)
      expect(parseRichText(plain)).toEqual([plain])
    }
  })

  it("reads what the old editor saved", () => {
    expect(
      plainText("<p>What&nbsp;is <strong>2</strong>&nbsp;&lt;&nbsp;3?</p>")
    ).toBe("What is 2 < 3?")
    expect(plainText("<p>H<sub>2</sub>O</p><p>is water</p>")).toBe(
      "H2O is water"
    )
  })

  it("finds formulas in plain text and in HTML", () => {
    expect(parseRichText("Is \\(x > 1\\)?")).toEqual([
      "Is ",
      { formula: "x > 1" },
      "?",
    ])
    expect(parseRichText("<p>\\(x &gt; 1\\)</p>")).toEqual([
      { tag: "p", children: [{ formula: "x > 1" }] },
    ])
  })

  it("never lets unknown tags or attributes through", () => {
    const nodes = parseRichText(
      `<p onclick="x()">a<img src=x onerror="x()"><script>x()</script></p></li>b`
    )
    expect(nodes).toEqual([{ tag: "p", children: ["a", "x()"] }, "b"])
  })
})

describe("answers", () => {
  it("joins plain and formatted answers without mixing them up", () => {
    expect(joinRichText(["x < 5", "b"], ", ")).toBe("x < 5, b")
    expect(
      plainText(joinRichText(["a <b> c", "<p>H<sub>2</sub></p>"], " > "))
    ).toBe("a c > H2")
    expect(joinRichText(["x < 5", "<p>b</p>"], ", ")).toBe("x &lt; 5, <p>b</p>")
  })

  it("knows which answers a dropdown can't show", () => {
    expect(["x < 5", "a &amp; b", "πr²"].some(isFormatted)).toBe(false)
    expect(["\\(x^2\\)", "<p>H<sub>2</sub>O</p>"].every(isFormatted)).toBe(true)
  })
})
