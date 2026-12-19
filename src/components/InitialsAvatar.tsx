import { cx, Icon } from "@/ds"

/** Server-safe initials avatar (no client JS). */
export function initials(name?: string): string {
  if (!name) return ""
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "")).toUpperCase()
}

export function InitialsAvatar({ name, size = 40, className }: { name?: string; size?: number; className?: string }) {
  const label = initials(name)
  return (
    <span
      className={cx("ds-avatar", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      title={name}
    >
      {label ? (
        <span aria-label={name} role="img">
          {label}
        </span>
      ) : (
        <Icon name="user" size={Math.round(size * 0.55)} />
      )}
    </span>
  )
}
