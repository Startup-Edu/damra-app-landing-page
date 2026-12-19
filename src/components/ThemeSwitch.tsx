"use client"

import { useEffect, useState } from "react"
import { RadioGroup } from "@/ds"
import { applyTheme, readThemePreference, type ThemePreference } from "./theme"

/** Light / dark / device setting, saved on this device. */
export function ThemeSwitch({ labels }: { labels: { theme: string; themeLight: string; themeDark: string; themeSystem: string } }) {
  const [pref, setPref] = useState<ThemePreference | undefined>(undefined)
  useEffect(() => {
    const id = window.setTimeout(() => setPref(readThemePreference()), 0)
    return () => window.clearTimeout(id)
  }, [])
  return (
    <RadioGroup
      label={labels.theme}
      name="theme"
      value={pref}
      onChange={(v) => {
        const p = v as ThemePreference
        setPref(p)
        applyTheme(p)
      }}
      options={[
        { value: "light", label: labels.themeLight },
        { value: "dark", label: labels.themeDark },
        { value: "system", label: labels.themeSystem },
      ]}
    />
  )
}
