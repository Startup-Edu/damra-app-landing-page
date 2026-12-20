import { cx } from "@/ds"

/** The brand's own colours and shape, from its "White on orange" artwork. Not design-system tokens: the logo looks the same in both themes. */
export const LOGO_ORANGE = "#eb6834"
/** Covers x and y 4–196, centred on 100. */
export const LOGO_MARK = (
  <g>
    <circle cx="100" cy="100" r="86" fill="none" stroke="#ffffff" strokeWidth="20" />
    <path d="M100 48 A52 52 0 0 1 100 152 Z" fill="#ffffff" />
  </g>
)

/** Logo and product name, side by side. */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={cx("h3 flex items-center gap-2 font-bold text-ink", className)}>
      {/* 188 px tile, 44 px corners and 112 px mark in the artwork, in the mark's own units. */}
      <svg viewBox="-61 -61 322 322" aria-hidden className="size-8 shrink-0">
        <rect x="-61" y="-61" width="322" height="322" rx="75" fill={LOGO_ORANGE} />
        {LOGO_MARK}
      </svg>
      Damra
    </span>
  )
}
