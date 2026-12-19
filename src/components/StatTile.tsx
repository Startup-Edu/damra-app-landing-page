import Link from "next/link"
import type { ReactNode } from "react"
import { cx } from "@/ds"

/** Compact label/value tile; renders as a link when `href` is given. */
export function StatTile({ label, value, icon, href, tone }: { label: string; value: string; icon?: ReactNode; href?: string; tone?: "brand" | "success" | "warning" }) {
  const body = (
    <>
      <span className={cx("flex items-center gap-1.5", tone === "brand" ? "text-primary-text" : tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : "text-ink-muted")}>
        {icon}
        <span className="caption">{label}</span>
      </span>
      <span className="h4 tabular-nums text-ink">{value}</span>
    </>
  )
  const className = "flex flex-col gap-1 rounded-lg border border-line bg-surface-raised p-3"
  return href ? (
    <Link href={href} className={cx(className, "transition-colors hover:bg-surface-hover")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  )
}
