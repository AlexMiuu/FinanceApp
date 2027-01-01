import type { ReactNode } from "react"
import { goalShares, type Bani } from "@/domain"
import { cn } from "@/lib/utils"

export const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"

/** The two people's colours, used the same way everywhere: you `block-ok` blue, the partner `ink`. */
export const MINE_FILL = "bg-block-ok"
export const PARTNER_FILL = "bg-ink"

/** A small key for the two colours; status is never colour alone, so the names are always beside it. */
export function PeopleKey({ partner, className }: { partner: string; className?: string }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-ar-4 gap-y-ar-1 text-caption text-ink-muted", className)}>
      <span className="inline-flex items-center gap-ar-2">
        <span aria-hidden="true" className={cn("size-[12px] rounded-[3px]", MINE_FILL)} />
        You
      </span>
      <span className="inline-flex items-center gap-ar-2">
        <span aria-hidden="true" className={cn("size-[12px] rounded-[3px]", PARTNER_FILL)} />
        {partner}
      </span>
    </p>
  )
}

/** A goal's bar: you, the partner, and what is still to go (hatched), as parts of the target. */
export function GoalBar({ target, mine, partners, label }: { target: Bani; mine: Bani; partners: Bani; label: string }) {
  const s = goalShares(target, mine, partners)
  return (
    <div role="img" aria-label={label} className="flex h-[18px] gap-[3px] overflow-hidden rounded-bar">
      {s.mine > 0 && <span className={cn("block", MINE_FILL)} style={{ width: `${s.mine * 100}%` }} />}
      {s.partner > 0 && <span className={cn("block", PARTNER_FILL)} style={{ width: `${s.partner * 100}%` }} />}
      {s.rest > 0 && <span className="ar-stripes block" style={{ width: `${s.rest * 100}%` }} />}
    </div>
  )
}

export function SectionHeading({ id, children, right }: { id: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-ar-3">
      <h2 id={id} className="text-heading text-ink">
        {children}
      </h2>
      {right}
    </div>
  )
}

/** Two small text buttons side by side: Accept / Decline, Withdraw. 44px tall. */
export function SmallButton({
  children,
  onClick,
  tone = "outline",
  label,
}: {
  children: ReactNode
  onClick: () => void
  tone?: "primary" | "outline"
  label?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "min-h-target rounded-pill px-ar-4 text-body font-semibold transition-colors",
        FOCUS,
        tone === "primary" ? "bg-block-ok text-on-block hover:brightness-110" : "border-[1.5px] border-edge text-ink hover:bg-tint"
      )}
    >
      {children}
    </button>
  )
}
