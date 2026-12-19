import { describe, expect, it } from "vitest"
import en from "@/i18n/en"
import km from "@/i18n/km"
import { ApiError } from "./api-core"
import { FLASH_CODES, flashMessage, isFlashCode, noticePath } from "./flash"
import { failureCode, formLocale, formText } from "./action-utils"

describe("flash notices", () => {
  it("recognizes known codes only", () => {
    expect(isFlashCode("reward-claimed")).toBe(true)
    expect(isFlashCode("nope")).toBe(false)
    expect(isFlashCode(undefined)).toBe(false)
  })

  it("has text for every code in both languages", () => {
    for (const code of FLASH_CODES) for (const t of [en, km]) expect(flashMessage(code, t)?.text, code).toBeTruthy()
  })

  it("renders localized success text with values", () => {
    expect(flashMessage("reward-claimed", en, { amount: 25 })).toEqual({
      tone: "success",
      text: "You claimed 25 coins.",
    })
    expect(flashMessage("package-unlocked", en)?.tone).toBe("success")
  })

  it("marks failure codes as danger", () => {
    expect(flashMessage("not-enough-coins", en)?.tone).toBe("danger")
    expect(flashMessage("generic", en)?.text).toBe(en.flash.generic)
  })

  it("returns null for an unknown code", () => {
    expect(flashMessage("whatever", en)).toBeNull()
  })

  it("builds redirect paths with extra values", () => {
    expect(noticePath("/en/wallet", "flash", "devices-signed-out", { count: 2 })).toBe(
      "/en/wallet?flash=devices-signed-out&count=2",
    )
    expect(noticePath("/km/me", "error", "avatar-invalid")).toBe("/km/me?error=avatar-invalid")
  })
})

describe("form helpers", () => {
  it("reads the locale hidden field with a Khmer default", () => {
    const enForm = new FormData()
    enForm.set("locale", "en")
    expect(formLocale(enForm)).toBe("en")
    const badForm = new FormData()
    badForm.set("locale", "fr")
    expect(formLocale(badForm)).toBe("km")
  })

  it("trims text fields", () => {
    const fd = new FormData()
    fd.set("packageId", "  01ABC  ")
    expect(formText(fd, "packageId")).toBe("01ABC")
    expect(formText(fd, "missing")).toBe("")
  })
})

describe("failureCode", () => {
  it("maps API errors through the caller's mapping", () => {
    const code = failureCode(new ApiError(403, "PACKAGE_LOCKED", undefined), (e) => (e.status === 403 ? "package-locked" : "generic"))
    expect(code).toBe("package-locked")
  })

  it("falls back to generic for non-API errors", () => {
    expect(failureCode(new Error("boom"), () => "package-locked")).toBe("generic")
  })
})
