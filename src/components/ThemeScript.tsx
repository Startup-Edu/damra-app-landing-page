"use client"

import { useEffect, useLayoutEffect } from "react"
import { readThemePreference, resolveTheme, THEME_BOOT_SCRIPT, themeScriptType } from "./theme"

/** Layout effect in the browser (before paint); a no-op effect during SSR. */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

/**
 * Applies the saved theme before first paint (no flash).
 *
 * The server sends a real inline <script> in <head>, executed by the browser
 * while parsing the HTML. When React renders this on the client (the root
 * layout remounts when the [lang] segment changes), the copy is sent as an
 * inert JSON data block: the code already ran, and React never warns about
 * scripts it creates on the client. The layout effect then restores the saved
 * theme in case that remount re-applied the server's default data-theme.
 */
export function ThemeScript() {
  const server = typeof window === "undefined"

  useIsomorphicLayoutEffect(() => {
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches
    document.documentElement.dataset.theme = resolveTheme(readThemePreference(), dark)
  }, [])

  return (
    <script
      type={themeScriptType(server)}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }}
    />
  )
}
