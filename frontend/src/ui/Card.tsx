import type { HTMLAttributes, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { formatLeiWhole } from "@/domain"
import type { Bani } from "@/domain"

/**
 * The stacked surfaces below the colour block: `card` fill, `radius-card`, 18px
 * top and 16px side padding. No borders, no shadows, no divider lines between
 * rows — spacing does that work.
 */
export function Card({ className, children, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn("rounded-card bg-card px-ar-4 pt-[18px] pb-ar-4", className)} {...props}>
      {children}
    </section>
  )
}

/** The big capital headings of Goals, Insights and Profile: "CHANGE IT", "THEME". */
export function DisplayHeading({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="font-display text-wordmark tracking-normal text-ink uppercase">
      {children}
    </h2>
  )
}

/**
 * A figure in the display face with its unit after it, smaller and muted. The
 * unit is always written, so the number is never read without its currency.
 */
export function Amount({
  value,
  size = "card",
  className,
}: {
  value: Bani
  size?: "card" | "page"
  className?: string
}) {
  return (
    <p
      className={cn(
        "font-display tabular-nums text-ink",
        size === "page" ? "text-amount-page" : "text-amount-card",
        className
      )}
    >
      {formatLeiWhole(value)}
      <span className="ml-[6px] text-unit text-ink-muted">lei</span>
    </p>
  )
}

/** A card's title on the left and its one figure on the right. */
export function CardHead({ title, amount, right }: { title: ReactNode; amount?: Bani; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-ar-3">
      <h2 className="text-heading text-ink">{title}</h2>
      {right}
      {amount !== undefined && <Amount value={amount} />}
    </div>
  )
}

/** The brass stamp: "5 of 6 days under", "All even". The only reward in the product. */
export function Stamp({ children }: { children: ReactNode }) {
  return (
    <span className="flex-none rounded-pill border-[1.5px] border-brass px-ar-3 py-[5px] text-caption font-semibold text-brass">
      {children}
    </span>
  )
}

/** A 12px progress track in `tint` filled with `accent`. Decorative — label it outside. */
export function ProgressBar({
  value,
  max,
  over = false,
  className,
}: {
  value: number
  max: number
  over?: boolean
  className?: string
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return (
    <div className={cn("h-[12px] w-full overflow-hidden rounded-bar bg-tint", className)} aria-hidden="true">
      <div className={cn("h-full rounded-bar", over ? "bg-accent-over" : "bg-accent")} style={{ width: `${pct}%` }} />
    </div>
  )
}
