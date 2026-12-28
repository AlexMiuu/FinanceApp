import type { ButtonHTMLAttributes, ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Every action is a pill, or a 44px disc for an icon. One primary per screen.
 *
 * `primary` is always `block-ok` — never orange, because orange means over the
 * limit. A primary with nothing to submit stays visible as an outline with
 * `aria-disabled`, rather than disappearing: the user should always see where the
 * action is. `aria-disabled` rather than `disabled` keeps it focusable, so a
 * keyboard user can reach it and read why it is not ready.
 */

type Variant = "primary" | "secondary" | "ghost"

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled"> & {
  variant?: Variant
  /** Renders as an outline with aria-disabled and swallows the click. */
  inactive?: boolean
  full?: boolean
  children: ReactNode
}

const BASE =
  "inline-flex items-center justify-center gap-ar-2 rounded-pill font-medium transition-colors " +
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink " +
  "disabled:cursor-not-allowed"

export function Button({
  variant = "primary",
  inactive = false,
  full = false,
  className,
  children,
  onClick,
  type = "button",
  ...props
}: Props) {
  const look = inactive
    ? "min-h-cta border-[1.5px] border-edge bg-transparent px-ar-5 text-button text-ink-muted cursor-default"
    : variant === "primary"
      ? "min-h-cta bg-block-ok px-ar-6 text-button text-on-block hover:brightness-110"
      : variant === "secondary"
        ? "min-h-field border-[1.5px] border-edge bg-transparent px-ar-5 text-button text-ink hover:bg-tint"
        : "min-h-target px-ar-3 text-label text-ink hover:bg-tint"

  return (
    <button
      type={type}
      aria-disabled={inactive || undefined}
      onClick={inactive ? undefined : onClick}
      className={cn(BASE, look, full && "w-full", className)}
      {...props}
    >
      {children}
    </button>
  )
}

/** 44px disc on `tint`. Always needs an accessible name — it has no text. */
export function IconButton({
  label,
  className,
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        "grid size-target flex-none place-items-center rounded-pill bg-tint text-ink transition-colors",
        "hover:brightness-125 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink",
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
