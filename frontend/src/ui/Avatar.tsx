import { cn } from "@/lib/utils"

/** A letter disc. Filled for the user, outlined for the partner. */
export function Avatar({
  name,
  size = 44,
  variant = "filled",
  className,
}: {
  name: string
  size?: number
  variant?: "filled" | "outline"
  className?: string
}) {
  const initial = (name.trim()[0] ?? "?").toUpperCase()
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "grid flex-none place-items-center rounded-pill border-2 border-ink font-bold",
        size >= 56 ? "text-empty-heading" : "text-body-strong",
        variant === "filled" ? "bg-ink text-page" : "bg-card text-ink",
        className
      )}
    >
      {initial}
    </span>
  )
}

/** The dashed partner disc of an empty state: `+` when nobody is invited, `?` while waiting. */
export function PendingAvatar({ glyph, size = 60 }: { glyph: "+" | "?"; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "grid flex-none place-items-center rounded-pill border-2 border-dashed border-edge font-bold text-ink-muted",
        size >= 56 ? "text-empty-heading" : "text-body-strong"
      )}
    >
      {glyph}
    </span>
  )
}
