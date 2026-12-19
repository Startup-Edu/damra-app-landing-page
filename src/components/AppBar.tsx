import type { ReactNode } from "react"

/** Top bar of a tab screen: title on the left, optional actions on the right. */
export function AppBar({ title, actions }: { title: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex h-14 items-center justify-between gap-3">
      <h1 className="h3 truncate text-ink">{title}</h1>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  )
}
