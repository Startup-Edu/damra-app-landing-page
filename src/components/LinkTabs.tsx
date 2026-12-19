import Link from "next/link"
import { cx } from "@/ds"

/** Switches between lists that each have their own address, so the choice survives a reload and Back. */
export function LinkTabs({ label, items, active }: { label: string; items: Array<{ key: string; label: string; href: string }>; active: string }) {
  return (
    <nav aria-label={label} className="flex gap-1 rounded-lg bg-surface-sunken p-1">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={item.key === active ? "page" : undefined}
          className={cx(
            "body-sm flex min-h-11 flex-1 items-center justify-center rounded-md px-2 text-center font-medium transition-colors",
            item.key === active ? "bg-surface-raised text-ink shadow-sm" : "text-ink-muted hover:text-ink",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
