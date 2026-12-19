"use client"

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react"
import { cx } from "../cx"
import { Icon, renderIcon, type IconLike } from "./Icon"

type Size = "sm" | "md" | "lg"

interface FieldShellProps {
  id: string
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  optional?: boolean
  optionalLabel?: string
  disabled?: boolean
  className?: string
  children: ReactNode
}

function FieldShell({ id, label, hint, error, optional, optionalLabel = "optional", disabled, className, children }: FieldShellProps) {
  return (
    <div className={cx("ds-field", !!error && "is-invalid", disabled && "is-disabled", className)}>
      {label ? (
        <label className="ds-field__label" htmlFor={id}>
          {label}
          {optional ? <span className="ds-field__opt"> ({optionalLabel})</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="ds-field__error" id={`${id}-msg`}>
          <Icon name="alert-circle" size={16} />
          {error}
        </p>
      ) : hint ? (
        <p className="ds-field__hint" id={`${id}-msg`}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
  label?: ReactNode
  hint?: ReactNode
  /** Error message; also sets aria-invalid and the danger border. */
  error?: ReactNode
  optional?: boolean
  optionalLabel?: string
  prefix?: IconLike
  suffix?: IconLike
  size?: Size
}

/** Labelled single-line input. Inputs stay ≥16px so mobile browsers don't zoom. */
export function TextField({ label, hint, error, optional, optionalLabel, prefix, suffix, size = "md", className, id: idProp, disabled, ...rest }: TextFieldProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optional={optional} optionalLabel={optionalLabel} disabled={disabled} className={className}>
      <div className={cx("ds-input", `ds-input--${size}`)}>
        {prefix ? <span className="ds-input__affix">{renderIcon(prefix, 18)}</span> : null}
        <input
          type="text"
          {...rest}
          id={id}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className="ds-input__el"
        />
        {suffix ? <span className="ds-input__affix">{renderIcon(suffix, 18)}</span> : null}
      </div>
    </FieldShell>
  )
}

export interface SelectOption {
  value: string
  label: ReactNode
  disabled?: boolean
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  optional?: boolean
  options: Array<SelectOption | string>
  placeholder?: string
  size?: Size
}

/** Native select, styled. */
export function Select({ label, hint, error, optional, options, placeholder, size = "md", className, id: idProp, disabled, defaultValue, value, ...rest }: SelectProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o))
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} optional={optional} disabled={disabled} className={className}>
      <div className={cx("ds-input", "ds-select", `ds-input--${size}`)}>
        <select
          {...rest}
          id={id}
          disabled={disabled}
          className="ds-input__el"
          value={value}
          defaultValue={value === undefined && defaultValue === undefined && placeholder ? "" : defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {opts.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="ds-select__chev">
          <Icon name="chevron-down" size={18} />
        </span>
      </div>
    </FieldShell>
  )
}
