import { useId, type InputHTMLAttributes, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { ChevronDownIcon } from "./icons"

/** Fields are quiet: outlines and lines, never filled boxes. Every one has a visible label. */

export function Overline({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <span id={id} className={cn("text-overline uppercase text-ink-muted", className)}>
      {children}
    </span>
  )
}

export function TextField({
  label,
  hint,
  error,
  className,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const auto = useId()
  const fieldId = id ?? auto
  const errorId = `${fieldId}-error`
  return (
    <div className="flex flex-col gap-ar-2">
      <label htmlFor={fieldId}>
        <Overline>{label}</Overline>
        {/* The label is capitals; the qualifier after it stays in sentence case. */}
        {hint && <span className="text-caption text-ink-muted"> · {hint}</span>}
      </label>
      <input
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          "min-h-field w-full rounded-control border-[1.5px] border-edge bg-transparent px-ar-4 text-body-strong font-normal text-ink",
          "placeholder:text-ink-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink",
          className
        )}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-note text-over-text">
          {error}
        </p>
      )}
    </div>
  )
}

/** A 24px native checkbox. The row around it provides the 44px target. */
export function Checkbox({
  checked,
  onChange,
  label,
  disabled,
  describedBy,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
  describedBy?: string
}) {
  return (
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={label}
      aria-describedby={describedBy}
      onChange={(e) => onChange(e.target.checked)}
      className="size-[24px] flex-none accent-block-ok focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-40"
    />
  )
}

/** "Day and repeat" — folded until needed, showing its current choice at the end. */
export function Disclosure({
  label,
  value,
  open,
  onToggle,
  children,
}: {
  label: string
  value: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  const id = useId()
  return (
    <div className="border-y border-line">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className="flex min-h-field w-full items-center justify-between gap-ar-3 px-ar-1 text-body-strong text-ink focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ink"
      >
        <span>{label}</span>
        <span className="flex items-center gap-ar-2 text-note text-ink-muted">
          {value}
          <ChevronDownIcon size={20} className={cn("flex-none transition-transform", open && "rotate-180")} />
        </span>
      </button>
      <div id={id} hidden={!open} className="pb-ar-3">
        {children}
      </div>
    </div>
  )
}

/** A setting: its name and what it does on the left, a switch on the right. */
export function SettingRow({
  label,
  description,
  children,
}: {
  label: ReactNode
  description?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="flex min-h-row items-center justify-between gap-ar-4 py-ar-3">
      <div className="min-w-0">
        <p className="text-label text-ink">{label}</p>
        {description && <p className="text-note text-ink-muted">{description}</p>}
      </div>
      {children}
    </div>
  )
}

/** A labelled on/off switch. The state is announced, and shown by position as well as colour. */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      // The track is 32px tall inside a 44px target.
      className="grid h-target w-[56px] flex-none place-items-center rounded-pill focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <span
        aria-hidden="true"
        className={cn("relative block h-[32px] w-[56px] rounded-pill border-2", checked ? "border-accent bg-accent" : "border-edge")}
      >
        <span className={cn("absolute top-[3px] size-[22px] rounded-pill", checked ? "left-[27px] bg-page" : "left-[3px] bg-edge")} />
      </span>
    </button>
  )
}
