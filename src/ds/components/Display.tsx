import type { ReactNode } from "react"
import { cx } from "../cx"
import { renderIcon, type IconLike } from "./Icon"

type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info"

export interface BadgeProps {
  tone?: Tone
  variant?: "soft" | "solid"
  dot?: boolean
  children: ReactNode
  className?: string
}

/** Short, non-interactive status label. Pair status colour with a word. */
export function Badge({ tone = "neutral", variant, dot, children, className }: BadgeProps) {
  return (
    <span className={cx("ds-badge", `ds-badge--${tone}`, variant === "solid" && "ds-badge--solid", className)}>
      {dot ? <span className="ds-badge__dot" aria-hidden /> : null}
      {children}
    </span>
  )
}

export interface TagProps {
  selected?: boolean
  children: ReactNode
  /** A remove control supplied by a client caller. */
  remove?: ReactNode
  className?: string
}

export function Tag({ selected, children, remove, className }: TagProps) {
  return (
    <span className={cx("ds-tag", selected && "is-selected", className)}>
      {children}
      {remove}
    </span>
  )
}

export interface CardProps {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  footer?: ReactNode
  interactive?: boolean
  children?: ReactNode
  className?: string
}

/** Raised container grouping related content. For a tappable card, wrap it in a link. */
export function Card({ title, description, actions, footer, interactive, children, className }: CardProps) {
  return (
    <section className={cx("ds-card", interactive && "is-interactive", className)}>
      {title || actions ? (
        <header className="ds-card__head">
          <div>
            {title ? <h3 className="ds-card__title">{title}</h3> : null}
            {description ? <p className="ds-card__desc">{description}</p> : null}
          </div>
          {actions ? <div className="ds-card__actions">{actions}</div> : null}
        </header>
      ) : null}
      {children ? <div className="ds-card__body">{children}</div> : null}
      {footer ? <footer className="ds-card__foot">{footer}</footer> : null}
    </section>
  )
}

export interface EmptyStateProps {
  icon?: IconLike
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon = "inbox", title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cx("ds-empty", className)}>
      <span className="ds-empty__icon">{renderIcon(icon, 24)}</span>
      <h3 className="ds-empty__title">{title}</h3>
      {description ? <p className="ds-empty__desc">{description}</p> : null}
      {action ? <div className="ds-empty__action">{action}</div> : null}
    </div>
  )
}
