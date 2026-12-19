/** Theme preference: stored per device (a viewer convenience, not account data). */
export type ThemePreference = "light" | "dark" | "system"
export const THEME_KEY = "dp_theme"

export function resolveTheme(pref: ThemePreference, prefersDark: boolean): "light" | "dark" {
  return pref === "system" ? (prefersDark ? "dark" : "light") : pref
}

export function readThemePreference(): ThemePreference {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return v === "dark" || v === "system" ? v : "light"
  } catch {
    return "light"
  }
}

export function applyTheme(pref: ThemePreference) {
  try {
    localStorage.setItem(THEME_KEY, pref)
  } catch {
    // storage blocked (private mode): the choice lasts for this page only
  }
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches
  document.documentElement.dataset.theme = resolveTheme(pref, dark)
}

/** Inline, before paint. Light is the default (design system › Themes). */
export const THEME_BOOT_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_KEY}");var d=p==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):(p==="dark"?"dark":"light");document.documentElement.dataset.theme=d}catch(e){}})()`

/**
 * `text/javascript` in the server HTML so the browser executes the bootstrap
 * during parsing; `application/json` on client renders, which React treats as
 * a data block (client-created scripts never execute).
 */
export function themeScriptType(server: boolean): "text/javascript" | "application/json" {
  return server ? "text/javascript" : "application/json"
}

