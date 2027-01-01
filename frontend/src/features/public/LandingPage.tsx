import { useId, useMemo, useRef, useState, type ReactNode } from "react"
import {
  JOB_KEYS,
  goalMonth,
  isBelowFullTime,
  monthsToGoal,
  planSquares,
  splitStatus,
  squareUnit,
  stepJob,
  type JobKey,
} from "@/domain"
import { useTheme } from "@/app/ThemeProvider"
import { navigate, ROUTES } from "@/lib/route"
import { cn } from "@/lib/utils"
import { Overline } from "@/ui/Field"
import { useI18n, type CopyKey } from "./i18n"
import { JOB_COPY, JOB_FILL } from "./jobs"
import { usePlan } from "./PlanProvider"
import {
  CountUp,
  Chip,
  FIELD,
  FOCUS,
  FOCUS_ON_BLOCK,
  LandingBar,
  Segmented,
  StepButton,
  
  
  
  
} from "./parts"
import { usePage, useMotionOff, useReveal, useSettled } from "./hooks"
import {
  GOALS,
  GOAL_NAME_MAX,
  capStatus,
  climbHeights,
  digits,
  fieldValue,
  goalPriceOf,
  isCapRule,
  lastSquareSmaller,
  localToday,
  netOf,
  salaryOf,
  splitLine,
  switchMode,
  taxOf,
  typedLei,
  weekDays,
  widthOf,
  CAP_TRIES_MAX,
  type GoalKey,
  type RuleIndex,
} from "./plan"

/* ── Layout ────────────────────────────────────────────────────────────── */

function Section({
  labelledBy,
  first = false,
  reveal = false,
  children,
}: {
  labelledBy: string
  first?: boolean
  reveal?: boolean
  children: ReactNode
}) {
  const ref = useReveal<HTMLElement>()
  return (
    <section
      ref={reveal ? ref : undefined}
      aria-labelledby={labelledBy}
      className={cn(
        "flex min-w-0 flex-col gap-ar-4 px-ar-5",
        first ? "pt-ar-3 min-[760px]:pt-[56px]" : "pt-[44px] min-[760px]:pt-[104px]",
        "min-[760px]:mx-auto min-[760px]:w-full min-[760px]:max-w-[720px] min-[760px]:gap-ar-5 min-[760px]:px-0"
      )}
    >
      {children}
    </section>
  )
}

function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2
      id={id}
      className="font-slab text-section-title text-balance min-[760px]:text-center min-[760px]:text-section-title-wide"
    >
      {children}
    </h2>
  )
}

function Lead({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn(className, "text-lead text-pretty text-ink-muted min-[760px]:mx-auto min-[760px]:max-w-[52ch] min-[760px]:text-center min-[760px]:text-lead-wide")}>
      {children}
    </p>
  )
}

function Note({ children, centred = false }: { children: ReactNode; centred?: boolean }) {
  return <p className={cn("text-note text-ink-muted", centred && "min-[760px]:text-center")}>{children}</p>
}

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-[14px] rounded-card bg-card px-ar-4 py-[18px]",
        "min-[760px]:gap-ar-4 min-[760px]:px-ar-7 min-[760px]:py-[28px]",
        className
      )}
    >
      {children}
    </div>
  )
}

/** A title on the left and a big figure with its unit on the right. */
function FigureRow({ title, children, as: Title = "h3" }: { title: ReactNode; children: ReactNode; as?: "h2" | "h3" }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-ar-3">
      <Title className="font-slab text-card-title [font-variant-numeric:lining-nums]">{title}</Title>
      {children}
    </div>
  )
}

function BigFigure({ children, unit, className }: { children: ReactNode; unit: string; className?: string }) {
  return (
    <b className={cn("whitespace-nowrap font-display text-calc-result tabular-nums", className)}>
      {children}
      <span className="ml-ar-1 text-unit-input text-ink-muted">{unit}</span>
    </b>
  )
}

/* ── 4.1 Headline and salary calculator ────────────────────────────────── */

function Calculator() {
  const { t, num, lei: leiLabel } = useI18n()
  const { plan, update } = usePlan()
  const h1 = useRef<HTMLHeadingElement>(null)
  usePage("hero.title", h1)
  const inputId = useId()

  const isGross = plan.mode === "gross"
  const salary = salaryOf(plan)
  const net = netOf(plan)
  const tax = taxOf(salary)
  const shown = isGross ? net : salary.gross
  const below = isBelowFullTime(plan.mode, typedLei(plan.value))
  const outLabel = t(isGross ? "calc.youTake" : "calc.yourGross")
  // Read once the typing stops, not on every keystroke.
  const announced = useSettled(`${outLabel} ${leiLabel(shown)}.`)

  return (
    <Section labelledBy="pub-hero" first>
      <h1
        id="pub-hero"
        ref={h1}
        tabIndex={-1}
        className="pub-rise font-slab text-landing-title text-balance outline-none min-[760px]:mx-auto min-[760px]:max-w-[11.5em] min-[760px]:text-center min-[760px]:text-landing-title-wide"
      >
        {t("hero.title")}
      </h1>
      <Lead className="pub-rise-late">{t("hero.sub")}</Lead>
      <Card className="pub-rise-late">
        <Segmented
          label={t("calc.which")}
          options={[
            { label: t("calc.fromGross"), pressed: isGross, onClick: () => update((p) => switchMode(p, "gross")) },
            { label: t("calc.fromNet"), pressed: !isGross, onClick: () => update((p) => switchMode(p, "net")) },
          ]}
        />
        <div className="flex flex-col gap-ar-2">
          <label htmlFor={inputId}>
            <Overline>{t(isGross ? "calc.grossLabel" : "calc.netLabel")}</Overline>
          </label>
          <span className="flex items-baseline gap-ar-2 border-b-2 border-ink">
            <input
              id={inputId}
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={plan.value}
              onChange={(e) => {
                const value = digits(e.target.value)
                update((p) => ({ ...p, value }))
              }}
              className={cn(
                "min-w-0 flex-1 bg-transparent font-display text-calc-input text-ink tabular-nums",
                FOCUS
              )}
            />
            <span className="text-unit-input text-ink-muted">{t("common.lei")}</span>
          </span>
        </div>
        <FigureRow title={outLabel} as="h2">
          <BigFigure unit={t("common.lei")}>
            <CountUp value={shown} format={num} />
          </BigFigure>
        </FigureRow>
        <p className="sr-only" aria-live="polite">
          {announced}
        </p>
        <div
          role="img"
          aria-label={t("calc.barLabel", { grossLei: leiLabel(salary.gross), net: num(salary.net), tax: num(tax) })}
          className="flex h-[22px] gap-[3px] overflow-hidden rounded-bar"
        >
          <span className="pub-width block min-w-0 bg-block-ok" style={{ width: widthOf(salary.net, salary.gross) }} />
          <span className="pub-width ar-stripes block min-w-0" style={{ width: widthOf(tax, salary.gross) }} />
        </div>
        <dl className="flex flex-col gap-[6px] text-note text-ink-muted tabular-nums">
          {(
            [
              ["calc.cas", salary.cas],
              ["calc.cass", salary.cass],
              ["calc.incomeTax", salary.incomeTax],
            ] as const
          ).map(([key, amount]) => (
            <div key={key} className="flex justify-between gap-ar-3">
              <dt>{t(key)}</dt>
              <dd className="font-semibold text-ink">−{num(amount)}</dd>
            </div>
          ))}
        </dl>
        {below && (
          <p role="status" className="text-note font-semibold text-over-text">
            {t("calc.belowMinimum")}
          </p>
        )}
      </Card>
    </Section>
  )
}

/* ── 4.2 Give every leu a job ──────────────────────────────────────────── */

const SQUARE_FILL: Record<JobKey | "none" | "over", string> = {
  ...JOB_FILL,
  none: "border-[1.5px] border-dashed border-edge",
  over: "bg-block-over",
}

function SplitSection() {
  const { t, num, lei: leiLabel } = useI18n()
  const { plan, update } = usePlan()
  const motionOff = useMotionOff()
  const net = netOf(plan)
  const { used, left } = splitStatus(net, plan.split)
  const line = splitLine(net, plan.split)
  const over = line === "over"
  const squares = planSquares(net, plan.split)
  const unit = squareUnit(net)
  const statusText = t(`split.${line}`)
  const announced = useSettled(`${leiLabel(left)} ${statusText}`)

  const gridLabel = t("split.gridLabel", {
    used: num(used),
    netLei: leiLabel(net),
    home: num(plan.split.home),
    food: num(plan.split.food),
    transport: num(plan.split.transport),
    fun: num(plan.split.fun),
    savings: num(plan.split.savings),
  })

  return (
    <Section labelledBy="pub-split">
      <SectionTitle id="pub-split">{t("split.title")}</SectionTitle>
      <Lead>{t("split.sub")}</Lead>
      <div
        // Replays the shake each time the plan goes over.
        key={over ? "over" : "ok"}
        className={cn(
          "rounded-card px-[18px] pb-ar-5 pt-[18px] text-on-block",
          over ? "pub-shake bg-block-over" : "bg-block-ok"
        )}
      >
        <b className="block font-display text-split-status tabular-nums">
          <CountUp value={Math.abs(left)} format={leiLabel} />
        </b>
        <span className="block text-body font-semibold">{statusText}</span>
      </div>
      <p className="sr-only" aria-live="polite">
        {announced}
      </p>
      <div
        role="img"
        aria-label={gridLabel}
        className="grid grid-cols-10 gap-[5px] min-[760px]:grid-cols-16 min-[760px]:gap-[6px]"
      >
        {squares.map((owner, i) => (
          <span
            // A square that changes job is a new square, so it pops.
            key={`${i}-${owner}`}
            className={cn("aspect-square rounded-[6px]", SQUARE_FILL[owner], owner !== "none" && !motionOff && "pub-pop")}
          />
        ))}
      </div>
      <Note centred>
        {t(lastSquareSmaller(net) ? "split.squareNoteSmaller" : "split.squareNote", { unitLei: leiLabel(unit) })}
      </Note>
      <div>
        {JOB_KEYS.map((job) => {
          const id = `pub-job-${job}`
          const name = t(JOB_COPY[job])
          return (
            <div key={job} className="flex min-h-[56px] items-center gap-[10px]">
              <span aria-hidden="true" className={cn("size-5 flex-none rounded-[6px]", JOB_FILL[job])} />
              <label htmlFor={id} className="min-w-0 flex-1 text-body font-semibold">
                {name}
              </label>
              <StepButton
                direction={-1}
                label={t("split.takeFrom", { unitLei: leiLabel(unit), job: name })}
                onClick={() => update((p) => ({ ...p, split: stepJob(net, p.split, job, -1) }))}
              />
              <input
                id={id}
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                value={fieldValue(plan.split[job])}
                onChange={(e) => {
                  const amount = typedLei(digits(e.target.value))
                  update((p) => ({ ...p, split: { ...p.split, [job]: amount } }))
                }}
                className={cn(
                  "min-h-target w-[84px] flex-none rounded-bar border-[1.5px] border-edge bg-transparent text-center font-display text-amount-row text-ink tabular-nums",
                  FOCUS
                )}
              />
              <StepButton
                direction={1}
                label={t("split.addTo", { unitLei: leiLabel(unit), job: name })}
                onClick={() => update((p) => ({ ...p, split: stepJob(net, p.split, job, 1) }))}
              />
            </div>
          )
        })}
      </div>
      <Note centred>{t("split.inApp")}</Note>
    </Section>
  )
}

/* ── 4.3 Name what you are saving for ──────────────────────────────────── */

const GOAL_COPY: Record<GoalKey, CopyKey> = {
  holiday: "goals.holiday",
  cushion: "goals.cushion",
  coat: "goals.coat",
  own: "goals.own",
}

function GoalsSection() {
  const { t, num, lei: leiLabel, months, monthName } = useI18n()
  const { plan, update } = usePlan()
  const price = goalPriceOf(plan)
  const perMonth = plan.split.savings
  const n = monthsToGoal(price, perMonth)
  const motionOff = useMotionOff()

  const title = plan.goal === "own" ? plan.goalName.trim() || t("goals.ownFallback") : t(GOAL_COPY[plan.goal])
  let line: string
  if (!price) line = t("goals.noPrice")
  else if (n === null) line = t("goals.noSavings")
  else {
    const month = goalMonth(localToday(), n)
    line = t("goals.date", {
      amountLei: leiLabel(perMonth),
      monthsCount: months(n),
      month: monthName(month),
      year: month.slice(0, 4),
    })
  }
  const announced = useSettled(line)

  return (
    <Section labelledBy="pub-goals" reveal>
      <SectionTitle id="pub-goals">{t("goals.title")}</SectionTitle>
      <Lead>{t("goals.sub")}</Lead>
      <Card>
        <div role="group" aria-label={t("goals.pick")} className="flex flex-wrap gap-ar-2">
          {GOALS.map((g) => (
            <Chip
              key={g.key}
              pressed={plan.goal === g.key}
              onClick={() => update((p) => ({ ...p, goal: g.key, goalChosen: true }))}
            >
              {t(GOAL_COPY[g.key])}
            </Chip>
          ))}
        </div>
        {plan.goal === "own" && (
          <div className="flex gap-ar-2">
            <input
              aria-label={t("goals.ownName")}
              placeholder={t("goals.ownName")}
              maxLength={GOAL_NAME_MAX}
              value={plan.goalName}
              onChange={(e) => {
                const goalName = e.target.value.slice(0, GOAL_NAME_MAX)
                update((p) => ({ ...p, goalName, goalChosen: true }))
              }}
              className={cn(FIELD, "flex-1")}
            />
            <input
              aria-label={t("goals.ownPrice")}
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={plan.goalPrice}
              onChange={(e) => {
                const goalPrice = digits(e.target.value)
                update((p) => ({ ...p, goalPrice, goalChosen: true }))
              }}
              className={cn(FIELD, "w-[112px] flex-none")}
            />
          </div>
        )}
        <FigureRow title={title}>
          <BigFigure unit={t("common.lei")}>
            <CountUp value={price} format={num} />
          </BigFigure>
        </FigureRow>
        <div aria-hidden="true" className="flex h-[96px] items-end gap-[3px]">
          {climbHeights(n).map((h, i, all) => (
            <span
              key={`${all.length}-${i}`}
              style={{ height: `${h}%` }}
              className={cn(
                "min-w-0 flex-1 rounded-t-[4px]",
                n ? "bg-brass" : "border-[1.5px] border-b-0 border-dashed border-edge",
                n && !motionOff && "pub-grow"
              )}
            />
          ))}
        </div>
        <p className="text-body font-semibold">{line}</p>
        <p className="sr-only" aria-live="polite">
          {announced}
        </p>
      </Card>
    </Section>
  )
}

/* ── 4.4 Prove it for one week ─────────────────────────────────────────── */

const RULES: Array<{ name: CopyKey; log: CopyKey; broke: CopyKey | null }> = [
  { name: "challenge.noDelivery", log: "challenge.logDelivery", broke: "challenge.brokeDelivery" },
  { name: "challenge.noTaxis", log: "challenge.logTaxi", broke: "challenge.brokeTaxi" },
  { name: "challenge.cook", log: "challenge.logLunch", broke: "challenge.brokeLunch" },
  { name: "challenge.cap", log: "challenge.logDinner", broke: null },
]

/** Monday to Sunday, 2 Nov 2026 onwards: only used to name the weekdays. */
const A_MONDAY = Date.UTC(2026, 10, 2)

function ChallengeSection() {
  const { t, num, lei: leiLabel, locale } = useI18n()
  const { plan, update } = usePlan()
  // A demo: nothing is saved, and choosing a rule starts it again.
  const [tries, setTries] = useState(0)
  const rule = RULES[plan.rule]
  const cap = isCapRule(plan.rule)
  const capNow = capStatus(tries)

  const days = useMemo(() => {
    const tag = locale === "ro" ? "ro-RO" : "en-GB"
    const long = new Intl.DateTimeFormat(tag, { weekday: "long", timeZone: "UTC" })
    const narrow = new Intl.DateTimeFormat(tag, { weekday: "narrow", timeZone: "UTC" })
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(A_MONDAY + i * 86400000)
      return { name: long.format(d), letter: narrow.format(d).toUpperCase() }
    })
  }, [locale])

  const line = cap
    ? capNow.over
      ? t("challenge.capOver", { amountLei: leiLabel(capNow.amount) })
      : t("challenge.capLeft", { amountLei: leiLabel(capNow.amount) })
    : tries > 0 && rule.broke
      ? t(rule.broke)
      : t("challenge.sixKept")

  const pick = (i: RuleIndex) => {
    update((p) => ({ ...p, rule: i }))
    setTries(0)
  }

  return (
    <Section labelledBy="pub-challenge" reveal>
      {/* TODO(decision) OPEN-QUESTIONS P2: weekly challenges are not in the app yet.
          Built as designed; do not release this section until they are, or remove it. */}
      <SectionTitle id="pub-challenge">{t("challenge.title")}</SectionTitle>
      <Lead>{t("challenge.sub")}</Lead>
      <Card>
        <div role="group" aria-label={t("challenge.pick")} className="flex flex-wrap gap-ar-2">
          {RULES.map((r, i) => (
            <Chip key={r.name} pressed={plan.rule === i} onClick={() => pick(i as RuleIndex)}>
              {t(r.name)}
            </Chip>
          ))}
        </div>
        {cap ? (
          <>
            <FigureRow title={t("challenge.capTitle")}>
              <BigFigure unit={t("challenge.capOf")} className={capNow.over ? "text-over-text" : undefined}>
                <CountUp value={capNow.spent} format={num} />
              </BigFigure>
            </FigureRow>
            <div
              role="img"
              aria-label={t("challenge.capLabel", { spent: num(capNow.spent) })}
              className="h-[18px] overflow-hidden rounded-pill ring-1 ring-edge ring-inset"
            >
              <span
                className={cn("pub-width block h-full rounded-pill", capNow.over ? "bg-block-over" : "bg-block-ok")}
                style={{ width: capNow.width }}
              />
            </div>
          </>
        ) : (
          <ul aria-label={t("challenge.week")} className="grid grid-cols-7 gap-ar-1">
            {weekDays(tries > 0).map((state, i) => (
              <li
                key={`${i}-${state}`}
                aria-label={t(
                  state === "ok" ? "challenge.dayKept" : state === "bad" ? "challenge.dayBroken" : "challenge.dayNotYet",
                  { day: days[i].name }
                )}
                className={cn(
                  "flex min-h-[56px] flex-col items-center justify-center gap-[2px] rounded-bar border-[1.5px] text-caption font-semibold",
                  state === "ok" && "border-block-ok bg-block-ok text-on-block",
                  state === "bad" && "pub-shake border-block-over bg-block-over text-on-block",
                  state === "off" && "border-dashed border-edge"
                )}
              >
                <span aria-hidden="true">{days[i].letter}</span>
                <span aria-hidden="true" className="min-h-[20px] text-body-strong font-bold">
                  {state === "ok" ? "✓" : state === "bad" ? "×" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p aria-live="polite" className="text-body font-semibold">
          {line}
        </p>
        <div className="flex flex-wrap gap-ar-2">
          <Chip onClick={() => setTries((n) => (cap ? Math.min(CAP_TRIES_MAX, n + 1) : 1))}>{t(rule.log)}</Chip>
          {tries > 0 && <Chip onClick={() => setTries((n) => (cap ? n - 1 : 0))}>{t("common.undo")}</Chip>}
        </div>
      </Card>
    </Section>
  )
}

/* ── 4.5 Two salaries, one plan ────────────────────────────────────────── */

function Initial({ who, size = "mini" }: { who: "me" | "partner"; size?: "mini" | "big" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid flex-none place-items-center rounded-pill font-bold",
        size === "big" ? "size-target text-body-strong" : "size-[32px] text-caption",
        who === "me" ? "bg-block-ok text-on-block" : "bg-ink text-page",
        size === "big" && who === "partner" && "-ml-ar-3 size-[50px] border-[3px] border-card"
      )}
    >
      {who === "me" ? "A" : "M"}
    </span>
  )
}

function SharedSection() {
  const { t } = useI18n()
  const [settled, setSettled] = useState(false)
  const rows = [
    { who: "me", name: "shared.groceries", paid: "shared.youPaid", amount: "320" },
    { who: "partner", name: "shared.internet", paid: "shared.partnerPaid", amount: "410" },
    { who: "me", name: "shared.dinner", paid: "shared.youPaid", amount: "180" },
  ] as const

  return (
    <Section labelledBy="pub-shared" reveal>
      {/* TODO(decision) OPEN-QUESTIONS P2: shared goals are not in the app yet. Built as
          designed; do not release this section until they are, or remove it. The figures
          are a fixed example (the footer says the names and amounts are made up). */}
      <SectionTitle id="pub-shared">{t("shared.title")}</SectionTitle>
      <Lead>{t("shared.sub")}</Lead>
      <Card>
        <div className="flex items-center gap-ar-3">
          <span className="flex items-center">
            <Initial who="me" size="big" />
            <Initial who="partner" size="big" />
          </span>
          <h3 className="font-slab text-card-title">{t("shared.month")}</h3>
        </div>
        <ul>
          {rows.map((r) => (
            <li key={r.name} className="flex min-h-[48px] items-center gap-ar-3">
              <Initial who={r.who} />
              <span className="min-w-0 flex-1">
                {t(r.name)}
                <small className="block text-caption text-ink-muted">{t(r.paid)}</small>
              </span>
              <b className="whitespace-nowrap tabular-nums">{r.amount}</b>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between gap-[10px] border-t-2 border-dashed border-edge pt-ar-3">
          <p role="status" className="font-semibold">
            {t(settled ? "shared.settled" : "shared.owes")}
          </p>
          <Chip onClick={() => setSettled((s) => !s)}>{t(settled ? "common.undo" : "shared.settle")}</Chip>
        </div>
      </Card>
      <Card>
        <h3 className="font-slab text-card-title">{t("shared.goalTitle")}</h3>
        <div role="img" aria-label={t("shared.goalBar")} className="flex h-[22px] gap-[3px] overflow-hidden rounded-bar">
          <span className="block w-[20%] bg-block-ok" />
          <span className="block w-[16.7%] bg-ink" />
          <span className="ar-stripes block w-[63.3%]" />
        </div>
        <Note>{t("shared.goalNote")}</Note>
      </Card>
      <Note centred>{t("shared.note")}</Note>
    </Section>
  )
}

/* ── 4.6 The rest, the end card, the footer ────────────────────────────── */

function RestSection() {
  const { t, lei: leiLabel } = useI18n()
  const { plan } = usePlan()
  const net = netOf(plan)
  const { used } = splitStatus(net, plan.split)
  const tiles = [
    ["more.numberTitle", "more.numberText"],
    ["more.tapsTitle", "more.tapsText"],
    ["more.importTitle", "more.importText"],
    ["more.weeksTitle", "more.weeksText"],
  ] as const

  return (
    <Section labelledBy="pub-more" reveal>
      <SectionTitle id="pub-more">{t("more.title")}</SectionTitle>
      <ul className="grid grid-cols-2 gap-[10px]">
        {tiles.map(([title, text]) => (
          <li key={title} className="flex flex-col gap-[6px] rounded-[18px] bg-card p-[14px]">
            <h3 className="font-slab text-tile-title">{t(title)}</h3>
            <p className="text-caption text-ink-muted">{t(text)}</p>
          </li>
        ))}
      </ul>
      <div className="mt-ar-2 flex flex-col gap-ar-3">
        {(
          [
            ["more.trackerTitle", "more.trackerText"],
            ["more.mathTitle", "more.mathText"],
          ] as const
        ).map(([title, text]) => (
          <div
            key={title}
            className="flex flex-col gap-[6px] rounded-card bg-card px-ar-4 py-[18px] min-[760px]:px-ar-6 min-[760px]:py-ar-5"
          >
            <h3 className="font-slab text-card-title">{t(title)}</h3>
            <Note>{t(text)}</Note>
          </div>
        ))}
        <div className="flex flex-col justify-center gap-ar-3 rounded-card bg-block-ok px-[18px] pb-ar-5 pt-[18px] text-on-block">
          <h3 className="font-slab text-card-title">
            {used > 0 ? t("end.planned", { usedLei: leiLabel(used) }) : t("end.waiting", { netLei: leiLabel(net) })}
          </h3>
          <button
            type="button"
            onClick={() => navigate(ROUTES.signup)}
            className={cn(
              "pub-press min-h-cta w-full rounded-pill bg-on-block px-ar-6 text-button text-on-block-ink",
              FOCUS_ON_BLOCK
            )}
          >
            {t("end.keep")}
          </button>
        </div>
      </div>
    </Section>
  )
}

function Footer() {
  const { t } = useI18n()
  const { theme, setTheme } = useTheme()
  return (
    <footer className="px-ar-5 pb-ar-7 pt-ar-6">
      <div className="mb-ar-4 flex justify-center">
        <Segmented
          label={t("nav.theme")}
          className="min-w-[220px]"
          options={[
            { label: t("nav.dark"), pressed: theme === "dark", onClick: () => setTheme("dark") },
            { label: t("nav.light"), pressed: theme === "light", onClick: () => setTheme("light") },
          ]}
        />
      </div>
      <p className="text-center text-caption text-ink-muted">{t("footer.rates")}</p>
    </footer>
  )
}

/** The landing page: a funnel built on the salary calculator (PUBLIC-PAGES §4). */
export default function LandingPage() {
  return (
    <div data-public-landing className="min-h-svh bg-page text-ink">
      <LandingBar />
      <main className="mx-auto max-w-[560px] min-[760px]:max-w-none">
        <Calculator />
        <SplitSection />
        <GoalsSection />
        <ChallengeSection />
        <SharedSection />
        <RestSection />
      </main>
      <Footer />
    </div>
  )
}
