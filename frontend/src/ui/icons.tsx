/**
 * The whole icon set, per the design system: inline SVG, 24px, 2px stroke, round
 * caps and joins, `currentColor`, no fill. Navigation, import, close, back, the
 * view swap on the status pill, and the few list affordances — nothing else.
 * No emoji, no icon fonts.
 */
import type { SVGProps } from "react"

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Svg({ size = 24, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  )
}

export const HomeIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 10.5 12 4l8 6.5" />
    <path d="M6 10v9.5h12V10" />
  </Svg>
)

export const ActivityIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 6h16" />
    <path d="M4 12h16" />
    <path d="M4 18h10" />
  </Svg>
)

export const InsightsIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 19V5" />
    <path d="M4 19h16" />
    <path d="m7 15 4-5 3 3 4-6" />
  </Svg>
)

export const GoalsIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
)

export const SharedIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="9" cy="9" r="3.5" />
    <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
    <path d="M16 6.2a3.5 3.5 0 0 1 0 6.6" />
    <path d="M17.5 19a5.6 5.6 0 0 0-2-4.3" />
  </Svg>
)

export const ProfileIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M5 20a7 7 0 0 1 14 0" />
  </Svg>
)

export const PlusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </Svg>
)

/** Import: an arrow going down into a tray. */
export const ImportIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4v10" />
    <path d="m8 10 4 4 4-4" />
    <path d="M4 16v2.5a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5V16" />
  </Svg>
)

export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m6 6 12 12" />
    <path d="m18 6-12 12" />
  </Svg>
)

export const BackIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19 12H5" />
    <path d="m11 6-6 6 6 6" />
  </Svg>
)

/** The view swap on the status pill: you ⇄ shared. */
export const SwapIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 9h13" />
    <path d="m14 6 3 3-3 3" />
    <path d="M20 15H7" />
    <path d="m10 12-3 3 3 3" />
  </Svg>
)

export const ChevronRightIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m9 5 7 7-7 7" />
  </Svg>
)

export const ChevronDownIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m5 9 7 7 7-7" />
  </Svg>
)

export const CheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m4 12.5 5 5L20 6.5" />
  </Svg>
)

export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </Svg>
)

export const FilterIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 6h16" />
    <path d="M7 12h10" />
    <path d="M10 18h4" />
  </Svg>
)

export const MinusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14" />
  </Svg>
)

/**
 * The Argali mark: the single-stroke spiral from design/assets/logo, inlined so it
 * follows `currentColor` — white on a colour block, ink on a light page.
 */
export function ArgaliMark({ size = 26, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-8 -13 116 116"
      fill="none"
      stroke="currentColor"
      strokeWidth={8}
      strokeLinecap="square"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d="M86 78H38L10 60V50L48 12A24 24 0 1 1 65 53A14 14 0 0 1 65 25A7 7 0 0 1 65 39" />
      <circle cx="32" cy="52" r="4.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** Mark plus the ARGALI wordmark, the pairing the brand guideline specifies. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-[9px] ${className}`}>
      <ArgaliMark size={26} />
      <span className="font-display text-wordmark">ARGALI</span>
    </span>
  )
}
