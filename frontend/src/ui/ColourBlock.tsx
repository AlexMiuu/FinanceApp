import { useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/app/ThemeProvider"
import { SwapIcon } from "./icons"

/**
 * The colour block: one number, white, on a solid colour that says whether the
 * user is on track. Blue while today is within the limit, orange when it is not;
 * never black text on it, and the status is always also in words.
 *
 * Phone: full-bleed, no radius, centred. Desktop: a `radius-card` card, left aligned.
 */
export function ColourBlock({
  over,
  striped = false,
  children,
  className,
}: {
  over: boolean
  /** The shared view adds diagonal hairlines so the two views differ without reading. */
  striped?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        "relative px-ar-5 pt-[14px] pb-ar-9 text-on-block",
        over ? "bg-block-over" : "bg-block-ok",
        "desktop:rounded-card desktop:px-ar-7 desktop:py-ar-6",
        className
      )}
    >
      {striped && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 desktop:rounded-card"
          style={{ backgroundImage: "repeating-linear-gradient(135deg, var(--ar-block-scrim) 0 2px, transparent 2px 12px)" }}
        />
      )}
      <div className="relative">{children}</div>
    </section>
  )
}

const ROLL_MS = 520
const FLAP_OUT_MS = 380
const FLAP_IN_MS = 480
const STAGGER_MS = 45

/**
 * The hero number. 20% of the viewport height, clamped 34–168px (SPEC section 3
 * overrides the flat 168px token), scaled by the text-size setting, tabular so a
 * digit change never shifts the layout.
 *
 * It rolls to a new value over 520ms. When `flapKey` changes — the Home pill flip
 * — it flaps instead: out in 380ms, content swaps, in over 480ms with each digit
 * 45ms behind the one before. Under reduced motion every change is instant.
 */
export function HeroNumber({
  value,
  flapKey = "",
  label,
  className,
}: {
  value: number
  flapKey?: string
  /** What a screen reader hears, e.g. "148 lei". */
  label: string
  className?: string
}) {
  const { motionOff } = useTheme()
  const [shown, setShown] = useState(value)
  const [phase, setPhase] = useState<"idle" | "out" | "in">("idle")
  const shownRef = useRef(value)
  shownRef.current = shown
  const lastKey = useRef(flapKey)

  useEffect(() => {
    const swapped = lastKey.current !== flapKey
    lastKey.current = flapKey

    if (motionOff) {
      setPhase("idle")
      setShown(value)
      return
    }

    if (swapped) {
      setPhase("out")
      const toIn = setTimeout(() => {
        setShown(value)
        setPhase("in")
      }, FLAP_OUT_MS)
      const toIdle = setTimeout(() => setPhase("idle"), FLAP_OUT_MS + FLAP_IN_MS + STAGGER_MS * 4)
      return () => {
        clearTimeout(toIn)
        clearTimeout(toIdle)
      }
    }

    setPhase("idle")
    const from = shownRef.current
    if (from === value) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ROLL_MS)
      setShown(Math.round(from + (value - from) * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    // A hidden tab gets no animation frames; the number must still end up right.
    const settle = setTimeout(() => setShown(value), ROLL_MS + 80)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(settle)
    }
  }, [value, flapKey, motionOff])

  return (
    <p className={cn("flex items-baseline justify-center gap-ar-2 desktop:justify-start", className)}>
      {/* The digits are split into spans so they can flap one after another, which
          would otherwise be read out one digit at a time. The number is announced
          once, in full, from here instead. */}
      <span className="sr-only">{label}</span>
      <span
        aria-hidden="true"
        className="inline-flex font-display text-hero-fluid tabular-nums [perspective:600px]"
      >
        {String(shown)
          .split("")
          .map((digit, i) => (
            <span
              key={i}
              className={cn("inline-block", phase === "out" && "argali-flap-out", phase === "in" && "argali-flap-in")}
              style={phase === "in" ? { animationDelay: `${i * STAGGER_MS}ms` } : undefined}
            >
              {digit}
            </span>
          ))}
      </span>
      <span aria-hidden="true" className="font-display text-unit-hero">
        lei
      </span>
    </p>
  )
}

/**
 * The status pill under the number. On Home it is a control only while sharing is
 * active, because that is the only time there is a second view to flip to; the
 * rest of the time it is plain text, and announcing it as a button would be a lie.
 */
export function StatusPill({
  children,
  leading,
  onFlip,
  flipped = false,
  label,
}: {
  children: ReactNode
  leading?: ReactNode
  onFlip?: () => void
  flipped?: boolean
  /** The button's accessible name. It must start from the words on the pill. */
  label?: string
}) {
  const { motionOff } = useTheme()
  const [spinning, setSpinning] = useState(false)
  const last = useRef(flipped)

  useEffect(() => {
    if (last.current === flipped) return
    last.current = flipped
    if (motionOff) return
    setSpinning(true)
    const t = setTimeout(() => setSpinning(false), 500)
    return () => clearTimeout(t)
  }, [flipped, motionOff])

  const shape =
    "inline-flex min-h-target items-center gap-ar-2 rounded-pill bg-block-scrim px-ar-4 py-ar-2 text-body font-semibold text-on-block"

  if (!onFlip) {
    return (
      <p className={shape}>
        {leading}
        <span>{children}</span>
      </p>
    )
  }

  return (
    <button
      type="button"
      onClick={onFlip}
      aria-label={label}
      className={cn(
        shape,
        spinning && "argali-flip",
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-on-block"
      )}
    >
      {leading}
      <span>{children}</span>
      <SwapIcon size={20} className="flex-none" />
    </button>
  )
}
