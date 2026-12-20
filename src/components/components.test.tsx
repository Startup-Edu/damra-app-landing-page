import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { Alert, Button, TextField } from "@/ds"
import { swapLocale } from "./LanguageSwitch"
import { isTabActive } from "./BottomNav"
import { isIosSafari } from "./InstallPrompt"
import { ThemeScript } from "./ThemeScript"
import { resolveTheme, themeScriptType, THEME_BOOT_SCRIPT, THEME_KEY } from "./theme"

vi.mock("next/navigation", () => ({ usePathname: () => "/km", useSearchParams: () => new URLSearchParams() }))

describe("design system port", () => {
  it("Button shows a spinner, disables itself and sets aria-busy while loading", () => {
    render(
      <Button variant="primary" loading loadingLabel="Working">
        Sign in
      </Button>,
    )
    const b = screen.getByRole("button", { name: /sign in/i })
    expect(b.hasAttribute("disabled")).toBe(true)
    expect(b.getAttribute("aria-busy")).toBe("true")
    expect(b.className).toContain("ds-btn--primary")
    expect(screen.getByRole("status").textContent).toContain("Working")
  })

  it("TextField links its label, and an error sets aria-invalid + describedby", () => {
    render(<TextField label="Email" error="Enter your email." name="email" />)
    const input = screen.getByLabelText("Email")
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(document.getElementById(input.getAttribute("aria-describedby")!)?.textContent).toContain("Enter your email.")
  })

  it("Alert uses role=alert only for danger", () => {
    const { rerender } = render(<Alert tone="danger">Bad</Alert>)
    expect(screen.getByRole("alert")).toBeTruthy()
    rerender(<Alert tone="success">Good</Alert>)
    expect(screen.queryByRole("alert")).toBeNull()
    expect(screen.getByRole("status")).toBeTruthy()
  })
})

describe("app helpers", () => {
  it("swaps the locale segment and keeps the rest of the path", () => {
    expect(swapLocale("/km/sign-in", "en")).toBe("/en/sign-in")
    expect(swapLocale("/en", "km")).toBe("/km")
    expect(swapLocale("/learn", "en")).toBe("/en/learn")
  })

  it("marks the right tab active (home only on exact match)", () => {
    expect(isTabActive("/km", "km", "")).toBe(true)
    expect(isTabActive("/km/learn", "km", "")).toBe(false)
    expect(isTabActive("/km/learn/123", "km", "/learn")).toBe(true)
    expect(isTabActive("/km/play/session", "km", "/learn")).toBe(true)
    expect(isTabActive("/en/play", "en", "/learn")).toBe(true)
    expect(isTabActive("/km/learning", "km", "/learn")).toBe(false)
    for (const page of ["/km/compete", "/km/battles/1", "/km/exams", "/km/contests/1/play"]) expect(isTabActive(page, "km", "/compete")).toBe(true)
    expect(isTabActive("/km/battles/1", "km", "")).toBe(false)
  })

  it("detects iOS Safari only when not installed and not another iOS browser", () => {
    const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1"
    expect(isIosSafari(safari, false)).toBe(true)
    expect(isIosSafari(safari, true)).toBe(false)
    expect(isIosSafari(safari.replace("Version/18.1", "CriOS/131.0"), false)).toBe(false)
    expect(isIosSafari("Mozilla/5.0 (Linux; Android 14) Chrome/131.0", false)).toBe(false)
  })

  it("resolves the system theme from the device preference", () => {
    expect(resolveTheme("system", true)).toBe("dark")
    expect(resolveTheme("system", false)).toBe("light")
    expect(resolveTheme("dark", false)).toBe("dark")
  })
})

describe("theme bootstrap", () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia
    localStorage.clear()
    document.documentElement.removeAttribute("data-theme")
  })

  it("renders an inert data block on the client so React never warns about scripts", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    const { container } = render(<ThemeScript />)
    const script = container.querySelector("script")
    expect(script?.getAttribute("type")).toBe("application/json")
    expect(script?.textContent).toBe(THEME_BOOT_SCRIPT)
    expect(error.mock.calls.flat().join(" ")).not.toContain("Encountered a script tag")
  })

  it("restores the saved theme when the client remounts the root layout", () => {
    localStorage.setItem(THEME_KEY, "dark")
    render(<ThemeScript />)
    expect(document.documentElement.dataset.theme).toBe("dark")
  })

  it("uses a runnable type in the server HTML and an inert one on the client", () => {
    expect(themeScriptType(true)).toBe("text/javascript")
    expect(themeScriptType(false)).toBe("application/json")
  })
})
