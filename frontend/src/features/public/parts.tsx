import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react"
import { BackIcon, Wordmark } from "@/ui/icons"
import { Overline } from "@/ui/Field"
import { cn } from "@/lib/utils"
import { navigate, ROUTES } from "@/lib/route"
import { useI18n } from "./i18n"
import { useMotionOff } from "./hooks"

/** The 3px focus ring. White on a colour block, ink everywhere else. */
export const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
export const FOCUS_ON_BLOCK = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-on-block"

/**
 * A figure that counts from its old value to the new one (650ms, ease-out). What is
 * drawn counts; what a screen reader hears is always the final value.
 */
export function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const motionOff = useMotionOff()
  const [shown, setShown] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    const start = from.current
    from.current = value
    if (motionOff || start === value) {
      setShown(value)
      return
    }
    let frame = 0
    const t0 = performance.now()
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 650)
      const eased = 1 - Math.pow(1 - k, 3)
      setShown(k < 1 ? Math.round(start + (value - start) * eased) : value)
      if (k < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      from.current = value
    }
  }, [value, motionOff])

  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}

/* ── Controls ──────────────────────────────────────────────────────────── */

/** RO | EN. Each button says its language's full name, in that language (its own `lang`). */
export function LangToggle({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n()
  const options = [
    { code: "ro", short: "RO", name: "Română" },
    { code: "en", short: "EN", name: "English" },
  ] as const
  return (
    <div
      role="group"
      aria-label={t("nav.language")}
      className={cn("flex gap-[2px] rounded-pill border-[1.5px] border-edge p-[3px]", className)}
    >
      {options.map((o) => (
        <button
          key={o.code}
          type="button"
          lang={o.code}
          aria-pressed={locale === o.code}
          onClick={() => setLocale(o.code)}
          className={cn(
            "min-h-target min-w-target rounded-pill text-caption font-bold",
            FOCUS,
            locale === o.code ? "bg-ink text-page" : "text-ink"
          )}
        >
          {/* The full name is heard, and the visible letters stay part of the name so
              voice control can say "RO" (WCAG 2.5.3). */}
          {o.short}
          <span className="sr-only"> {o.name}</span>
        </button>
      ))}
    </div>
  )
}

/** Two (or more) pressed-state buttons in a pill: the salary mode, the theme, start or not. */
export function Segmented({
  label,
  options,
  className,
}: {
  label: string
  options: Array<{ label: string; pressed: boolean; onClick: () => void }>
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("grid grid-cols-2 gap-ar-1 rounded-pill border-[1.5px] border-edge p-ar-1", className)}
    >
      {options.map((o) => (
        <button
          key={o.label}
          type="button"
          aria-pressed={o.pressed}
          onClick={o.onClick}
          className={cn(
            "pub-press min-h-target rounded-pill px-ar-3 text-note font-semibold",
            FOCUS,
            o.pressed ? "bg-ink text-page" : "text-ink"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Chip({
  pressed,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        "pub-press min-h-target whitespace-nowrap rounded-pill border-[1.5px] px-ar-4 text-note font-semibold",
        FOCUS,
        pressed ? "border-ink bg-ink text-page" : "border-edge text-ink",
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

/** The round − and + beside a figure. */
export function StepButton({
  label,
  direction,
  large = false,
  onClick,
}: {
  label: string
  direction: 1 | -1
  large?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "pub-press grid flex-none place-items-center rounded-pill border-[1.5px] border-edge text-unit font-semibold text-ink",
        large ? "size-[52px]" : "size-target",
        FOCUS
      )}
    >
      <span aria-hidden="true">{direction === 1 ? "+" : "−"}</span>
    </button>
  )
}

/** The blue primary. `busy` disables it while a request runs and keeps its label. */
export function PrimaryButton({
  busy = false,
  className,
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      type={type}
      disabled={busy}
      aria-busy={busy || undefined}
      className={cn(
        "pub-press min-h-cta w-full flex-none rounded-pill bg-block-ok px-ar-6 text-button text-on-block",
        "hover:brightness-110 disabled:cursor-progress disabled:opacity-80",
        FOCUS,
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

/** Outline pill on a `page` fill, so the ridge never runs under its text. */
export function OutlineButton({
  className,
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(
        "pub-press min-h-field w-full rounded-pill border-[1.5px] border-edge bg-page px-ar-5 text-body-strong font-semibold text-ink",
        "hover:bg-tint",
        FOCUS,
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function LinkButton({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex min-h-target items-center justify-center px-ar-2 text-body font-semibold text-accent underline underline-offset-2",
        FOCUS,
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

/* ── Fields ────────────────────────────────────────────────────────────── */

export const FIELD =
  "min-h-field w-full min-w-0 rounded-control border-[1.5px] border-edge bg-page px-ar-4 text-body-strong font-normal text-ink " +
  "placeholder:text-ink-muted aria-invalid:border-over-text " +
  FOCUS

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="text-note font-semibold text-over-text">
      {children}
    </p>
  )
}

/**
 * A labelled field with its error under it, linked by aria-describedby and
 * aria-invalid (PUBLIC-PAGES §10). `after` sits beside the input (Show/Hide).
 */
export const Field = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & {
    label: string
    hint?: string
    error?: string | null
    after?: ReactNode
  }
>(function Field({ label, hint, error, after, className, id, ...props }, ref) {
  const auto = useId()
  const fieldId = id ?? auto
  const errorId = `${fieldId}-error`
  return (
    <div className="flex flex-col gap-ar-2">
      <label htmlFor={fieldId}>
        <Overline>{label}</Overline>
        {hint && <span className="text-caption text-ink-muted"> {hint}</span>}
      </label>
      <div className="flex gap-ar-2">
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(FIELD, className)}
          {...props}
        />
        {after}
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  )
})

/** Password with Show/Hide beside it. Paste is allowed; there are no composition rules. */
export const PasswordField = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string; hint?: string; error?: string | null }
>(function PasswordField(props, ref) {
  const { t } = useI18n()
  const [shown, setShown] = useState(false)
  return (
    <Field
      ref={ref}
      type={shown ? "text" : "password"}
      {...props}
      after={
        <button
          type="button"
          aria-pressed={shown}
          onClick={() => setShown((s) => !s)}
          className={cn(
            "min-h-field min-w-[72px] flex-none rounded-control border-[1.5px] border-edge bg-page px-ar-3 text-note font-semibold text-ink",
            FOCUS
          )}
        >
          {shown ? t("form.hide") : t("form.show")}
        </button>
      }
    />
  )
})

/* ── Brand, bar, header, ridge ─────────────────────────────────────────── */

/**
 * The landing bar. Under 760px: language and brand on a 60px row that scrolls away,
 * and the two account buttons on a second row that stays (sticky at -60px). From
 * 760px: one 76px row, sticky at the top, lined up with a 1080px width.
 */
export function LandingBar() {
  const { t } = useI18n()
  const pill = cn(
    "pub-press min-h-[48px] whitespace-nowrap rounded-pill border-[1.5px] px-[18px] text-body font-bold min-[760px]:px-ar-6",
    FOCUS
  )
  return (
    <header
      className={cn(
        "sticky top-[-60px] z-20 grid grid-cols-[auto_1fr] items-center gap-x-ar-3 border-b border-line bg-page px-ar-4",
        "[grid-template-areas:'lang_brand'_'auth_auth']",
        "min-[760px]:top-0 min-[760px]:flex min-[760px]:min-h-[76px] min-[760px]:gap-[14px] min-[760px]:py-ar-3",
        "min-[760px]:px-[max(32px,calc((100%-1080px)/2))]"
      )}
    >
      <LangToggle className="[grid-area:lang] justify-self-start min-[760px]:order-2" />
      <div className="flex h-[60px] items-center justify-self-end [grid-area:brand] min-[760px]:order-1 min-[760px]:mr-auto min-[760px]:h-auto">
        <Wordmark className="text-ink" />
      </div>
      <nav
        aria-label={t("nav.account")}
        className="grid grid-cols-2 gap-[10px] pb-[10px] pt-ar-2 [grid-area:auth] min-[760px]:order-3 min-[760px]:flex min-[760px]:p-0"
      >
        <button type="button" onClick={() => navigate(ROUTES.signin)} className={cn(pill, "border-edge bg-page text-ink")}>
          {t("nav.signin")}
        </button>
        <button
          type="button"
          onClick={() => navigate(ROUTES.signup)}
          className={cn(pill, "border-block-ok bg-block-ok text-on-block")}
        >
          {t("nav.signup")}
        </button>
      </nav>
    </header>
  )
}

/** The mountain ridge behind the auth screens. Decorative. */
export function Ridge() {
  return (
    <svg
      viewBox="0 0 1170 160"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none fixed bottom-0 left-0 z-0 h-[clamp(170px,34vh,340px)] w-full"
    >
      <path
        className="fill-block-ok opacity-10"
        d="M0 96L60 72L118 88L190 40L252 82L318 30L372 90L440 62L500 96L566 70L630 92L702 34L760 84L828 18L892 88L958 56L1020 96L1092 66L1170 90V160H0Z"
      />
      <path
        className="fill-block-ok opacity-[0.12]"
        d="M0 128L84 98L152 118L226 80L300 122L388 92L466 126L548 100L620 130L706 90L790 124L870 94L948 130L1034 96L1106 120L1170 104V160H0Z"
      />
      <path
        className="fill-none stroke-accent opacity-35 [stroke-dasharray:.1_12] [stroke-linecap:round] [stroke-width:4]"
        d="M430 146L500 132L570 142L640 122L710 136L770 112"
      />
      <circle className="fill-accent opacity-55" cx="770" cy="112" r="6" />
    </svg>
  )
}

/**
 * Sign up, sign in, code check and first day: back button, language, brand; the
 * ridge behind; one centred column up to 480px. `onBack` omitted: no back arrow.
 */
export function AuthLayout({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="relative min-h-svh bg-page text-ink">
      <Ridge />
      <div className="relative z-[1] mx-auto flex min-h-svh w-full max-w-[480px] flex-col">
        <header className="flex min-h-[60px] flex-none items-center gap-[9px] px-ar-5 py-ar-2 max-[389px]:gap-ar-2 max-[389px]:px-ar-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={t("nav.back")}
              className={cn("grid size-target flex-none place-items-center rounded-pill bg-tint text-ink", FOCUS)}
            >
              <BackIcon />
            </button>
          )}
          <LangToggle className="ml-auto" />
          <Wordmark className="ml-ar-1 text-ink" />
        </header>
        <main className="pub-enter flex flex-1 flex-col gap-[14px] px-ar-5 pb-ar-5 pt-ar-1">{children}</main>
      </div>
    </div>
  )
}

/** Headline on the auth screens: Zilla Slab, focusable so the route can move focus to it. */
export const Headline = forwardRef<HTMLHeadingElement, { size?: "auth" | "section"; children: ReactNode; className?: string }>(
  function Headline({ size = "section", children, className }, ref) {
    return (
      <h1
        ref={ref}
        tabIndex={-1}
        className={cn(
          "font-slab text-balance outline-none",
          size === "auth" ? "text-auth-title" : "text-section-title",
          className
        )}
      >
        {children}
      </h1>
    )
  }
)
