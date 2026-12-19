import type { ButtonHTMLAttributes, ReactNode } from "react"
import { cx } from "../cx"
import { renderIcon, type IconLike } from "./Icon"

type Variant = "primary" | "secondary" | "ghost" | "danger"
type Size = "sm" | "md" | "lg"

export interface SpinnerProps {
  size?: number
  label?: string
  className?: string
}

/** Indeterminate loading indicator in currentColor. */
export function Spinner({ size = 20, label = "Loading", className }: SpinnerProps) {
  return (
    <span className={cx("ds-spinner", className)} role="status" style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
        <circle cx={12} cy={12} r={9.5} fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={3} />
        <path d="M12 2.5a9.5 9.5 0 019.5 9.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      </svg>
      <span className="ds-sr">{label}</span>
    </span>
  )
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Default `secondary`. One `primary` per view. */
  variant?: Variant
  /** Default `md` (40px). Use `lg` (48px) on mobile. */
  size?: Size
  /** Shows a spinner, disables the button and sets aria-busy. */
  loading?: boolean
  /** Accessible text for the spinner while loading. */
  loadingLabel?: string
  iconStart?: IconLike
  iconEnd?: IconLike
  fullWidth?: boolean
  children: ReactNode
}

export function Button({
  variant = "secondary",
  size = "md",
  loading,
  loadingLabel = "Working",
  iconStart,
  iconEnd,
  fullWidth,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  const isz = size === "sm" ? 16 : 20
  return (
    <button
      type={type}
      {...rest}
      className={cx("ds-btn", `ds-btn--${variant}`, `ds-btn--${size}`, fullWidth && "ds-btn--full", loading && "is-loading", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? <Spinner size={isz} label={loadingLabel} /> : iconStart ? renderIcon(iconStart, isz) : null}
      <span className="ds-btn__label">{children}</span>
      {!loading && iconEnd ? renderIcon(iconEnd, isz) : null}
    </button>
  )
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconLike
  /** Required: becomes aria-label and title. */
  label: string
  variant?: Variant
  size?: Size
}

export function IconButton({ icon, label, variant = "ghost", size = "md", className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      {...rest}
      className={cx("ds-btn", `ds-btn--${variant}`, `ds-btn--${size}`, "ds-iconbtn", className)}
      aria-label={label}
      title={label}
    >
      {renderIcon(icon, size === "sm" ? 16 : 20)}
    </button>
  )
}

/** Class names for styling a link (e.g. next/link) as a design-system button. */
export function buttonClass({ variant = "secondary", size = "md", fullWidth }: { variant?: Variant; size?: Size; fullWidth?: boolean } = {}) {
  return cx("ds-btn", `ds-btn--${variant}`, `ds-btn--${size}`, fullWidth && "ds-btn--full")
}
