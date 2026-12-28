import type { ButtonHTMLAttributes, ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Chips and segments pick between a few known things. Always text, always at
 * least 44px high, and selection is never carried by colour alone — a pressed
 * chip is both filled and bold, and announces `aria-pressed`.
 */

const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Set only on chips that toggle (Split with Mihai); it drives `aria-pressed`. */
  pressed?: boolean
  /** The "pick" chip: an `ink` outline, because it holds a suggestion to confirm. */
  suggestion?: boolean
  /** `card` fill, no outline — a repeat of something the user already did. */
  soft?: boolean
  children: ReactNode
}

export function Chip({ pressed, suggestion, soft, className, children, type = "button", ...props }: ChipProps) {
  const look = pressed
    ? "border-[1.5px] border-ink bg-ink font-bold text-page"
    : soft
      ? "bg-card text-ink"
      : suggestion
        ? "border-[1.5px] border-ink text-ink"
        : "border-[1.5px] border-edge text-ink"

  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cn(
        "inline-flex min-h-target flex-none items-center gap-ar-2 rounded-pill px-ar-4 text-body whitespace-nowrap transition-colors",
        FOCUS,
        look,
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

type Option<T> = { value: T; label: string }

/** The joined two-way control: one outline, the picked side filled `ink`. Went out / Came in. */
export function Segment<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: Array<Option<T>>
  value: T
  onChange: (value: T) => void
  label: string
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex overflow-hidden rounded-control border-[1.5px] border-edge", className)}
    >
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "min-h-target flex-1 px-ar-3 text-body transition-colors",
              "focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-edge",
              on ? "bg-ink font-bold text-page" : "text-ink"
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Separate 14px-radius choices that wrap: theme, text size, period, the filter groups. */
export function Choices<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<Option<T>>
  value: T
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-ar-2">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "min-h-target rounded-control border-[1.5px] px-ar-4 text-body transition-colors",
              FOCUS,
              on ? "border-ink bg-ink font-bold text-page" : "border-edge text-ink hover:bg-tint"
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
