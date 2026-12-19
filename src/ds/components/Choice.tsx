"use client"

import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react"
import { cx } from "../cx"
import { Icon } from "./Icon"

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode
  description?: ReactNode
  indeterminate?: boolean
}

export function Checkbox({ label, description, indeterminate, className, disabled, ...rest }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate
  }, [indeterminate])
  return (
    <label className={cx("ds-check", disabled && "is-disabled", className)}>
      <input type="checkbox" ref={ref} {...rest} disabled={disabled} className="ds-check__input" />
      <span className="ds-check__box" aria-hidden>
        <Icon name={indeterminate ? "minus" : "check"} size={14} strokeWidth={2.5} />
      </span>
      <span className="ds-check__text">
        <span className="ds-check__label">{label}</span>
        {description ? <span className="ds-check__desc">{description}</span> : null}
      </span>
    </label>
  )
}

export interface RadioOption {
  value: string
  label: ReactNode
  description?: ReactNode
  disabled?: boolean
}

export interface RadioGroupProps {
  label?: ReactNode
  name?: string
  options: RadioOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  orientation?: "vertical" | "horizontal"
  className?: string
}

export function RadioGroup({ label, name: nameProp, options, value: valueProp, defaultValue, onChange, orientation, className }: RadioGroupProps) {
  const autoName = useId()
  const name = nameProp ?? autoName
  const [own, setOwn] = useState(defaultValue)
  const value = valueProp !== undefined ? valueProp : own
  const change = (v: string) => {
    if (valueProp === undefined) setOwn(v)
    onChange?.(v)
  }
  return (
    <fieldset className={cx("ds-radiogroup", orientation === "horizontal" && "ds-radiogroup--h", className)}>
      {label ? <legend className="ds-field__label">{label}</legend> : null}
      <div className="ds-radiogroup__items">
        {options.map((o) => (
          <label key={o.value} className={cx("ds-check", "ds-radio", o.disabled && "is-disabled")}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              disabled={o.disabled}
              onChange={() => change(o.value)}
              className="ds-check__input"
            />
            <span className="ds-check__box" aria-hidden />
            <span className="ds-check__text">
              <span className="ds-check__label">{o.label}</span>
              {o.description ? <span className="ds-check__desc">{o.description}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export interface SwitchProps {
  label?: ReactNode
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  disabled?: boolean
  className?: string
}

/** Immediate on/off setting (no save step). */
export function Switch({ label, checked, defaultChecked, onChange, disabled, className }: SwitchProps) {
  const [own, setOwn] = useState(!!defaultChecked)
  const on = checked !== undefined ? checked : own
  const toggle = () => {
    if (disabled) return
    if (checked === undefined) setOwn(!on)
    onChange?.(!on)
  }
  return (
    <label className={cx("ds-switch", disabled && "is-disabled", className)}>
      <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={toggle} className={cx("ds-switch__track", on && "is-on")}>
        <span className="ds-switch__thumb" />
      </button>
      {label ? <span className="ds-check__label">{label}</span> : null}
    </label>
  )
}
