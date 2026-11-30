import { useState, type KeyboardEvent, type PointerEvent } from "react"
import { CATEGORY_LABEL, daysInMonth, formatLeiWhole, lei, type Bani, type CategoryKey } from "@/domain"
import { cn } from "@/lib/utils"
import { useStore } from "@/app/store"
import { useDerived, type Derived } from "@/app/selectors"
import { Amount, Card, DisplayHeading } from "@/ui/Card"
import { Button } from "@/ui/Button"
import { Choices } from "@/ui/Chip"
import { MinusIcon, PlusIcon } from "@/ui/icons"
import { monthName, monthShort, shortDate, weekdayShort } from "@/app/dates"

/**
 * Insights: how the month is going, and where the money went.
 *
 * The projection is always labelled a guess, because it is one. The chart can be
 * read three ways — by touch, by arrow keys, and as a sentence by a screen
 * reader — so nothing depends on hovering.
 */

const CATEGORY_STEP = lei(50)
const CATEGORY_MAX = lei(9950)

type Series = Derived["cumulative"]
type Period = "week" | "month"

export function InsightsScreen({ onOpenCategory }: { onOpenCategory: (key: CategoryKey) => void }) {
  const d = useDerived()
  const [period, setPeriod] = useState<Period>("month")
  const [scrub, setScrub] = useState<number | null>(null)

  const series: Series = period === "month" ? d.cumulative : d.weekCumulative
  const active = scrub === null ? series.length - 1 : Math.min(scrub, series.length - 1)
  const point = series[active]
  const saved = point.limitRunning - point.running
  const scrubbing = scrub !== null

  const title = scrubbing
    ? `Spent by the end of ${shortDate(point.date)}`
    : period === "week"
      ? "Spent this week so far"
      : `Spent in ${monthName(d.today)} so far`

  return (
    <div className="flex flex-col gap-ar-4 px-ar-4 desktop:px-0">
      <section aria-live="polite">
        <h2 className="text-heading text-ink">{title}</h2>
        <Amount value={point.running} size="page" className="mt-ar-1" />
        <p className={cn("mt-ar-2 text-body-strong", saved >= 0 ? "text-accent" : "text-over-text")}>
          {saved >= 0
            ? `${formatLeiWhole(saved)} lei saved ${scrubbing ? "by then" : "so far"}, against your limit`
            : `${formatLeiWhole(saved)} lei over your limit ${scrubbing ? "by then" : "so far"}`}
        </p>
      </section>

      {period === "month" && !scrubbing && (
        <p className="rounded-card border-2 border-dashed border-edge px-ar-4 py-ar-3 text-body text-ink-muted">
          On pace for {formatLeiWhole(d.onPaceFor)} lei by {daysInMonth(d.today)} {monthShort(d.today)},{" "}
          {formatLeiWhole(d.paceUnder)} {d.paceUnder >= 0 ? "under" : "over"} your {monthName(d.today)} limit of{" "}
          {formatLeiWhole(d.monthLimit)}. A guess, not spent yet.
        </p>
      )}

      <Choices
        label="Period"
        value={period}
        onChange={(next) => {
          setPeriod(next)
          setScrub(null)
        }}
        options={[
          { value: "week", label: "This week" },
          { value: "month", label: "This month" },
        ]}
      />

      <CumulativeChart series={series} active={active} onScrub={setScrub} />

      <MonthCard />

      <Categories onOpenCategory={onOpenCategory} />
    </div>
  )
}

const W = 360
const H = 200
const PAD = 8

function CumulativeChart({
  series,
  active,
  onScrub,
}: {
  series: Series
  active: number
  onScrub: (index: number | null) => void
}) {
  const last = series[series.length - 1]
  const max = Math.max(last.running, last.limitRunning, 1)
  const x = (i: number) => PAD + (series.length < 2 ? 0 : (i / (series.length - 1)) * (W - PAD * 2))
  const y = (v: Bani) => H - PAD - (v / max) * (H - PAD * 2)
  const line = (value: (p: Series[number]) => Bani) =>
    series.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(value(p))}`).join(" ")

  function indexAt(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width))
    return Math.round(ratio * (series.length - 1))
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") return onScrub(null)
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (step === 0) return
    e.preventDefault()
    onScrub(Math.max(0, Math.min(series.length - 1, active + step)))
  }

  const gap = last.limitRunning - last.running
  const summary = `Spending so far: ${formatLeiWhole(last.running)} lei, against ${formatLeiWhole(
    last.limitRunning
  )} if you spent exactly your limit each day, ${formatLeiWhole(gap)} ${gap >= 0 ? "under" : "over"}.`

  return (
    <figure>
      <div
        role="slider"
        tabIndex={0}
        aria-label={summary}
        aria-valuemin={1}
        aria-valuemax={series.length}
        aria-valuenow={active + 1}
        aria-valuetext={`${shortDate(series[active].date)}, ${formatLeiWhole(series[active].running)} lei spent`}
        onKeyDown={onKeyDown}
        className="rounded-control focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          aria-hidden="true"
          className="block w-full touch-pan-y"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            onScrub(indexAt(e))
          }}
          onPointerMove={(e) => {
            if (e.buttons > 0) onScrub(indexAt(e))
          }}
        >
          <path
            d={line((p) => p.limitRunning)}
            fill="none"
            stroke="var(--ar-edge)"
            strokeWidth={2}
            strokeDasharray="2 6"
            strokeLinecap="round"
          />
          <path d={line((p) => p.running)} fill="none" stroke="var(--ar-accent)" strokeWidth={3} strokeLinejoin="round" />
          <circle cx={x(active)} cy={y(series[active].running)} r={6} fill="var(--ar-accent)" />
        </svg>
      </div>
      <div className="mt-ar-1 flex justify-between text-caption text-ink-muted" aria-hidden="true">
        <span>
          {weekdayShort(series[0].date)} {Number(series[0].date.slice(8))}
        </span>
        <span>Today</span>
      </div>
      <figcaption className="mt-ar-2 text-note text-ink-muted">
        The dotted line is spending exactly your limit. Drag across the chart to read a day.
      </figcaption>
    </figure>
  )
}

function MonthCard() {
  const d = useDerived()
  const scale = Math.max(d.monthLimit, d.onPaceFor, d.monthSpent, 1)
  const pct = (v: Bani) => `${(v / scale) * 100}%`

  return (
    <Card aria-labelledby="months-title">
      <div className="flex items-start justify-between gap-ar-3">
        <DisplayHeading id="months-title">Month by month</DisplayHeading>
        <p className="text-right text-note text-ink-muted">dotted: that month&rsquo;s limit</p>
      </div>
      {/* TODO(decision #9): earlier months are mock numbers in the prototype and
          need a history endpoint. Until then only the real, current month shows. */}
      <div className="mt-ar-4 flex flex-col items-start gap-ar-2" aria-hidden="true">
        <div className="relative h-[120px] w-[56px]">
          <div
            className="absolute inset-x-0 bottom-0 rounded-bar border-2 border-dashed border-edge"
            style={{ height: pct(d.onPaceFor) }}
          />
          <div className="absolute inset-x-0 bottom-0 rounded-bar bg-ink" style={{ height: pct(d.monthSpent) }} />
          <div
            className="absolute -inset-x-ar-2 border-t-2 border-dotted border-ink-muted"
            style={{ bottom: pct(d.monthLimit) }}
          />
        </div>
        <span className="w-[56px] text-center text-caption font-bold text-ink">{monthShort(d.today)}</span>
      </div>
      <p className="mt-ar-3 text-note text-ink">
        {monthName(d.today)} so far: {formatLeiWhole(d.monthSpent)} lei. The dashed outline is where it is heading,{" "}
        {formatLeiWhole(d.onPaceFor)}.
      </p>
      <p className="mt-ar-1 text-caption text-ink-muted">Earlier months appear once Argali has a history to show.</p>
    </Card>
  )
}

type CategoryTotal = Derived["byCategory"][number]

function Categories({ onOpenCategory }: { onOpenCategory: (key: CategoryKey) => void }) {
  const { actions } = useStore()
  const d = useDerived()
  const [editing, setEditing] = useState(false)

  // While editing, every category is listed in a fixed order so rows do not jump.
  const shown = editing
    ? [...d.byCategory].sort((a, b) => a.key.localeCompare(b.key))
    : d.byCategory.filter((c) => c.spent > 0)
  const attention = editing ? [] : shown.filter((c) => c.over).sort((a, b) => a.remaining - b.remaining)
  const rest = shown.filter((c) => !attention.includes(c))

  const list = (items: CategoryTotal[]) => (
    <ul className="mt-ar-2 flex flex-col gap-ar-2">
      {items.map((c) => (
        <CategoryRow
          key={c.key}
          total={c}
          editing={editing}
          onOpen={() => onOpenCategory(c.key)}
          onLimit={(limit) => actions.setCategoryLimit(c.key, limit)}
        />
      ))}
    </ul>
  )

  return (
    <Card aria-labelledby="categories-title">
      <div className="flex items-center justify-between gap-ar-3">
        <DisplayHeading id="categories-title">Categories</DisplayHeading>
        <Button variant="secondary" aria-pressed={editing} onClick={() => setEditing((v) => !v)}>
          {editing ? "Done" : "Edit limits"}
        </Button>
      </div>
      <p className="mt-ar-2 text-note text-ink-muted">
        {editing
          ? "Monthly limit for each category, in steps of 50 lei. Zero means no limit."
          : `${monthName(d.today)}, against the monthly limit you set for each. Tap a category to see its expenses.`}
      </p>

      {attention.length > 0 && (
        <>
          <h3 className="mt-ar-4 text-body-strong text-over-text">Needs attention</h3>
          {list(attention)}
          {rest.length > 0 && <h3 className="mt-ar-4 text-body-strong text-ink-muted">On track</h3>}
        </>
      )}
      {rest.length > 0 && list(rest)}
    </Card>
  )
}

const stepButton =
  "grid size-target flex-none place-items-center rounded-control border-[1.5px] border-edge text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"

function CategoryRow({
  total: c,
  editing,
  onOpen,
  onLimit,
}: {
  total: CategoryTotal
  editing: boolean
  onOpen: () => void
  onLimit: (limit: Bani) => void
}) {
  const label = CATEGORY_LABEL[c.key]
  const note =
    c.limit === 0 ? "No limit set" : `${formatLeiWhole(c.remaining)} ${c.over ? "over" : "left"}`
  // Without a limit there is nothing to measure against, so the bar shows the share of spending.
  const fill = c.limit > 0 ? Math.min(100, (c.spent / c.limit) * 100) : c.share * 100

  const summary = (
    <span className="block min-w-0 flex-1">
      <span className="flex items-baseline justify-between gap-ar-3">
        <span className="text-body-strong text-ink">{label}</span>
        <span className="flex-none text-note text-ink-muted tabular-nums">
          {formatLeiWhole(c.spent)}
          {c.limit > 0 && ` / ${formatLeiWhole(c.limit)}`}
        </span>
      </span>
      <span aria-hidden="true" className="mt-ar-2 block h-[10px] overflow-hidden rounded-bar bg-tint">
        <span
          className={cn("block h-full rounded-bar", c.over ? "bg-accent-over" : c.limit > 0 ? "bg-accent" : "bg-edge")}
          style={{ width: `${fill}%` }}
        />
      </span>
      <span className="mt-ar-1 flex items-baseline justify-between gap-ar-3 text-caption">
        <span className={c.over ? "font-bold text-over-text" : "text-ink-muted"}>{note}</span>
        <span className="text-ink-muted tabular-nums">{Math.round(c.share * 100)}% of spending</span>
      </span>
    </span>
  )

  if (!editing) {
    return (
      <li>
        <button
          type="button"
          onClick={onOpen}
          className="flex min-h-row w-full rounded-control py-ar-2 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {summary}
        </button>
      </li>
    )
  }

  return (
    <li className="flex items-center justify-between gap-ar-3 py-ar-1">
      <span className="min-w-0">
        <span className="block text-body-strong text-ink">{label}</span>
        <span className="block text-caption text-ink-muted">{formatLeiWhole(c.spent)} lei spent so far</span>
      </span>
      <span className="flex flex-none items-center gap-ar-2">
        <button
          type="button"
          aria-label={`Lower the ${label} limit by 50 lei`}
          onClick={() => onLimit(Math.max(0, c.limit - CATEGORY_STEP))}
          className={stepButton}
        >
          <MinusIcon size={20} />
        </button>
        <span aria-live="polite" className="min-w-[72px] text-center text-body-strong text-ink tabular-nums">
          {c.limit === 0 ? "No limit" : formatLeiWhole(c.limit)}
        </span>
        <button
          type="button"
          aria-label={`Raise the ${label} limit by 50 lei`}
          onClick={() => onLimit(Math.min(CATEGORY_MAX, c.limit + CATEGORY_STEP))}
          className={stepButton}
        >
          <PlusIcon size={20} />
        </button>
      </span>
    </li>
  )
}
