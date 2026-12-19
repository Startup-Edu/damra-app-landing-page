import type { ReactNode } from "react"
import { cx } from "../cx"
import { Icon, type IconName } from "./Icon"

type Tone = "neutral" | "info" | "success" | "warning" | "danger"

const TONE_ICON: Record<Tone, IconName> = {
  info: "info",
  success: "check-circle",
  warning: "alert-triangle",
  danger: "alert-circle",
  neutral: "info",
}

export interface AlertProps {
  /** Default `info`. */
  tone?: Tone
  title?: ReactNode
  children?: ReactNode
  action?: ReactNode
  /** A dismiss control (e.g. an IconButton) rendered at the end; Alert itself stays server-safe. */
  dismiss?: ReactNode
  className?: string
}

/** Inline, persistent message about the page or a section. */
export function Alert({ tone = "info", title, children, action, dismiss, className }: AlertProps) {
  return (
    <div className={cx("ds-alert", `ds-alert--${tone}`, className)} role={tone === "danger" ? "alert" : "status"}>
      <span className="ds-alert__icon">
        <Icon name={TONE_ICON[tone]} size={20} />
      </span>
      <div className="ds-alert__body">
        {title ? <p className="ds-alert__title">{title}</p> : null}
        {children ? <div className="ds-alert__text">{children}</div> : null}
        {action ? <div className="ds-alert__action">{action}</div> : null}
      </div>
      {dismiss}
    </div>
  )
}

export interface ToastProps {
  tone?: Tone
  title: ReactNode
  description?: ReactNode
  /** Extra controls (action / close buttons) supplied by the client caller. */
  children?: ReactNode
  className?: string
}

/** Brief confirmation on the inverse surface; position and timing are the caller's. */
export function Toast({ tone = "neutral", title, description, children, className }: ToastProps) {
  return (
    <div className={cx("ds-toast", className)} role="status" aria-live="polite">
      {tone !== "neutral" ? (
        <span className={`ds-toast__icon ds-toast__icon--${tone}`}>
          <Icon name={TONE_ICON[tone]} size={20} />
        </span>
      ) : null}
      <div className="ds-toast__body">
        <p className="ds-toast__title">{title}</p>
        {description ? <p className="ds-toast__desc">{description}</p> : null}
      </div>
      {children}
    </div>
  )
}

export interface ProgressProps {
  value?: number
  max?: number
  label?: string
  showValue?: boolean
  className?: string
}

/** Determinate bar (value) or indeterminate (no value). */
export function Progress({ value, max = 100, label, showValue = true, className }: ProgressProps) {
  const pct = value == null ? null : Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={cx("ds-progress", className)}>
      {label ? (
        <div className="ds-progress__head">
          <span>{label}</span>
          {pct != null && showValue ? <span className="ds-progress__val">{Math.round(pct)}%</span> : null}
        </div>
      ) : null}
      <div
        className={cx("ds-progress__track", pct == null && "is-indeterminate")}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label}
      >
        <div className="ds-progress__bar" style={pct == null ? undefined : { width: `${pct}%` }} />
      </div>
    </div>
  )
}

export interface SkeletonProps {
  width?: number | string
  height?: number | string
  circle?: boolean
  className?: string
}

export function Skeleton({ width = "100%", height = 16, circle, className }: SkeletonProps) {
  return <span className={cx("ds-skeleton", circle && "is-circle", className)} aria-hidden style={{ width, height }} />
}
