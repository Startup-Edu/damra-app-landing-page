"use client"

import { useId, useState, type KeyboardEvent, type ReactNode } from "react"
import { cx } from "../cx"
import { Icon } from "./Icon"
import { IconButton } from "./Button"

/* ---------- Avatar (falls back to initials when the image fails) ---------- */

export function initials(name?: string): string {
  if (!name) return ""
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "")).toUpperCase()
}

export interface AvatarProps {
  name?: string
  src?: string | null
  size?: number
  status?: "online" | "away" | "busy" | "offline"
  className?: string
}

export function Avatar({ name, src, size = 40, status, className }: AvatarProps) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={cx("ds-avatar", className)} style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }} title={name}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- tiny avatar; src may be any API file URL
        <img src={src} alt={name ?? ""} width={size} height={size} onError={() => setFailed(true)} />
      ) : name ? (
        <span aria-label={name} role="img">
          {initials(name)}
        </span>
      ) : (
        <Icon name="user" size={Math.round(size * 0.55)} />
      )}
      {status ? <span className={`ds-avatar__status ds-avatar__status--${status}`} aria-label={status} /> : null}
    </span>
  )
}

/* ---------- Tabs ---------- */

export interface TabItem {
  id: string
  label: ReactNode
  content?: ReactNode
  count?: number
  disabled?: boolean
}

export interface TabsProps {
  items: TabItem[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  className?: string
}

export function Tabs({ items, value: valueProp, defaultValue, onChange, className }: TabsProps) {
  const [own, setOwn] = useState(defaultValue ?? items[0]?.id)
  const value = valueProp !== undefined ? valueProp : own
  const base = useId()
  const select = (id: string) => {
    if (valueProp === undefined) setOwn(id)
    onChange?.(id)
  }
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!d) return
    const idx = items.findIndex((i) => i.id === value)
    const next = items[(idx + d + items.length) % items.length]
    select(next.id)
    document.getElementById(`${base}-t-${next.id}`)?.focus()
  }
  const active = items.find((i) => i.id === value)
  return (
    <div className={cx("ds-tabs", className)}>
      <div className="ds-tabs__list" role="tablist" onKeyDown={onKey}>
        {items.map((i) => {
          const on = i.id === value
          return (
            <button
              key={i.id}
              id={`${base}-t-${i.id}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls={`${base}-p`}
              tabIndex={on ? 0 : -1}
              disabled={i.disabled}
              className={cx("ds-tabs__tab", on && "is-active")}
              onClick={() => select(i.id)}
            >
              {i.label}
              {i.count != null ? <span className="ds-tabs__count">{i.count}</span> : null}
            </button>
          )
        })}
      </div>
      {active && active.content != null ? (
        <div className="ds-tabs__panel" role="tabpanel" id={`${base}-p`} aria-labelledby={`${base}-t-${active.id}`} tabIndex={0}>
          {active.content}
        </div>
      ) : null}
    </div>
  )
}

/* ---------- Dialog ---------- */

export interface DialogProps {
  open: boolean
  title: ReactNode
  description?: ReactNode
  onClose?: () => void
  closeLabel?: string
  actions?: ReactNode
  size?: "sm" | "md" | "lg"
  tone?: "default" | "danger"
  children?: ReactNode
}

/** The browser keeps Tab inside the dialog; closing it puts focus back on the button that opened it. */
const showAsModal = (dialog: HTMLDialogElement) => {
  dialog.showModal()
  return () => dialog.close()
}

/** Modal dialog with scrim; closes on Escape and scrim click when onClose is given. */
export function Dialog({ open, title, description, onClose, closeLabel = "Close", actions, size = "md", tone, children }: DialogProps) {
  const tid = useId()
  if (!open) return null
  return (
    <dialog
      ref={showAsModal}
      className="ds-dialog__scrim"
      role={tone === "danger" ? "alertdialog" : undefined}
      aria-labelledby={tid}
      onCancel={(e) => {
        e.preventDefault()
        onClose?.()
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className={cx("ds-dialog", `ds-dialog--${size}`)}>
        <header className="ds-dialog__head">
          <h2 id={tid} className="ds-dialog__title">
            {title}
          </h2>
          {onClose ? <IconButton icon="x" label={closeLabel} size="sm" onClick={onClose} /> : null}
        </header>
        {description ? <p className="ds-dialog__desc">{description}</p> : null}
        {children ? <div className="ds-dialog__body">{children}</div> : null}
        {actions ? <footer className="ds-dialog__foot">{actions}</footer> : null}
      </div>
    </dialog>
  )
}
