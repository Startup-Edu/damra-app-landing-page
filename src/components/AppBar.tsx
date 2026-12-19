import Link from "next/link"
import type { ReactNode } from "react"
import { Icon } from "@/ds"

/** Top bar of a screen: a way back (on screens below a tab), the title, and optional actions on the right. */
export function AppBar({ title, back, actions }: { title: ReactNode; back?: { href: string; label: string }; actions?: ReactNode }) {
  return (
    <header className="flex h-14 items-center gap-1">
      {back ? (
        <Link href={back.href} aria-label={back.label} title={back.label} className="-ml-3 flex size-12 shrink-0 items-center justify-center text-ink-muted hover:text-ink">
          <Icon name="chevron-left" size={24} />
        </Link>
      ) : null}
      <h1 className="h3 min-w-0 flex-1 truncate text-ink">{title}</h1>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  )
}
