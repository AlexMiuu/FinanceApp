import { useRef, type KeyboardEvent } from "react"
import { cn } from "@/lib/utils"
import { Stamp } from "@/ui/Card"
import { formatLei, formatLeiWhole, formatSignedWhole, type Bani, type DayCell, type ISODate, type SharedDayCell, type WeekView } from "@/domain"
import { longDate, relativeDay, weekdayLetter, weekdayLong, weekdayShort } from "@/app/dates"

/**
 * The week card: the pot, the line that explains it, the brass stamp, and one
 * column per day. It only draws — every figure comes from `src/domain`.
 *
 * Every bar is scaled against a single maximum so a big day shrinks the rest and
 * the limit line moves with them; scaling each bar on its own would make two
 * different amounts look the same height. The picked day's detail is always in
 * the line above the chart, never in a tooltip.
 */

/** Height of the tallest bar the chart can draw. */
const PLOT = 112
/** The weekday row under the bars; it grows with the text-size setting. */
const LETTERS = "28px * var(--ar-ts)"
/** Room above the tallest bar for the picked day's large figure. */
const FIGURES = "34px * var(--ar-ts)"

type Cell = DayCell & Partial<Pick<SharedDayCell, "mine" | "partner">>

type Props = {
  days: Cell[]
  potLeft: Bani
  daysUnder: number
  daysElapsed: number
  picked: ISODate
  onPick: (date: ISODate) => void
} & (
  | { shared?: false; equation: WeekView["equation"]; partnerName?: undefined }
  | { shared: true; equation?: undefined; partnerName: string }
)

export function WeekCard(props: Props) {
  const { days, potLeft, daysUnder, daysElapsed, picked, onPick, shared = false } = props
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})

  const today = days.find((d) => d.state === "today")!
  const detail = days.find((d) => d.date === picked) ?? today
  const limit = today.limit
  const scale = Math.max(...days.map((d) => d.spent), limit * 1.6)
  const height = (v: Bani) => (scale > 0 ? Math.round((v / scale) * PLOT) : 0)

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (step === 0) return
    e.preventDefault()
    const next = days[(index + step + days.length) % days.length]
    onPick(next.date)
    refs.current[next.date]?.focus()
  }

  const when = relativeDay(detail.date, today.date)

  return (
    <section aria-labelledby="week-title" className="rounded-card bg-card px-ar-4 pt-ar-4 pb-ar-3">
      <div className="flex items-start justify-between gap-ar-3">
        <h2 id="week-title" className="text-heading text-ink">
          {shared ? "Shared this week" : "Left this week"}
        </h2>
        <Stamp>
          {daysUnder} of {daysElapsed} days under
        </Stamp>
      </div>

      <p
        className="-mt-[2px] font-display text-week-fluid text-ink tabular-nums"
      >
        {formatSignedWhole(potLeft)}
        <span className="ml-[6px] text-[0.62em] text-ink-muted">lei</span>
      </p>

      {props.shared ? (
        <p className="mt-ar-1 flex flex-wrap gap-x-ar-4 text-caption text-ink-muted">
          <span className="flex items-center gap-ar-2">
            <span aria-hidden="true" className="size-[12px] rounded-[3px] bg-accent" /> You
          </span>
          <span className="flex items-center gap-ar-2">
            <span aria-hidden="true" className="size-[12px] rounded-[3px] bg-ink-muted" /> {props.partnerName}
          </span>
        </p>
      ) : (
        <p className="mt-ar-1 text-caption text-ink-muted">{equationText(props.equation, days)}</p>
      )}

      {/* The focus view: the picked day's detail, always visible above the chart. */}
      <p aria-live="polite" className="mt-ar-3 flex items-baseline justify-between gap-ar-3 text-note text-ink">
        <span>
          <strong className="font-bold">
            {weekdayShort(detail.date)} {Number(detail.date.slice(8))}
            {when === "today" && " · today"}
          </strong>
          <span className="ml-ar-2">{detailText(detail, props.partnerName)}</span>
        </span>
        <strong className={cn("flex-none font-bold", detail.over && "text-over-text")}>{outcomeText(detail)}</strong>
      </p>

      <div
        className="relative -mx-[4px] mt-ar-2"
        style={{ height: `calc(${PLOT}px + ${FIGURES} + ${LETTERS})` }}
      >
        <ul className="flex h-full items-stretch">
          {days.map((d, i) => {
            const on = d.date === detail.date
            const future = d.state === "future"
            return (
              <li key={d.date} className={cn("min-w-0", on ? "flex-[1.45]" : "flex-1")}>
                <button
                  ref={(el) => {
                    refs.current[d.date] = el
                  }}
                  type="button"
                  aria-pressed={on}
                  aria-label={columnLabel(d, props.partnerName)}
                  onClick={() => onPick(d.date)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={cn(
                    "flex h-full w-full flex-col items-center justify-end rounded-control",
                    "focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-ink",
                    on && "bg-tint"
                  )}
                >
                  {!future && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mb-ar-1 tabular-nums leading-none",
                        on ? "font-display text-amount-focus" : "text-caption",
                        d.over ? "font-bold text-over-text" : "text-ink"
                      )}
                    >
                      {formatLeiWhole(d.spent)}
                    </span>
                  )}

                  {future ? (
                    <span aria-hidden="true" className="w-[60%] border-t-2 border-dotted border-edge" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex flex-col-reverse overflow-hidden rounded-[8px]",
                        on ? "w-[82%]" : "w-[62%]"
                      )}
                      style={{ height: Math.max(4, height(d.spent)) }}
                    >
                      <span
                        className={cn(
                          "w-full",
                          d.over ? "bg-accent-over" : d.state === "today" ? "bg-ink" : "bg-accent",
                          shared ? "flex-none border-t border-card" : "flex-1"
                        )}
                        style={shared ? { height: height(d.mine ?? 0) } : undefined}
                      />
                      {shared && <span className={cn("w-full flex-1", d.over ? "bg-accent-over opacity-70" : "bg-ink-muted")} />}
                    </span>
                  )}

                  <span
                    aria-hidden="true"
                    className={cn("flex items-center text-caption", on ? "font-bold text-ink" : "text-ink-muted")}
                    style={{ height: `calc(${LETTERS})` }}
                  >
                    {weekdayLetter(d.date)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        {/* The daily limit, at the height it sits at in this week's scale. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-ink opacity-50"
          style={{ bottom: `calc(${LETTERS} + ${height(limit)}px)` }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 w-[13%] text-center text-caption leading-tight text-ink-muted"
          style={{ bottom: `calc(${LETTERS} + ${height(limit) + 5}px)` }}
        >
          Limit {formatLeiWhole(limit)}
        </span>
      </div>
    </section>
  )
}

/** "824 saved earlier + 148 today + 310 Sunday", or the over-limit form of it. */
function equationText(eq: WeekView["equation"], days: Cell[]): string {
  const earlier =
    eq.savedEarlier >= 0
      ? `${formatLeiWhole(eq.savedEarlier)} saved earlier`
      : `${formatLeiWhole(eq.savedEarlier)} overspent earlier`
  const today =
    eq.leftToday >= 0
      ? ` + ${formatLeiWhole(eq.leftToday)} today`
      : ` − ${formatLeiWhole(eq.leftToday)} over today`
  const firstLater = days.find((d) => d.state === "future")
  const later = !firstLater
    ? ""
    : ` + ${formatLeiWhole(eq.laterTotal)} ${eq.laterDays === 1 ? weekdayLong(firstLater.date) : `next ${eq.laterDays} days`}`
  return earlier + today + later
}

function detailText(d: Cell, partnerName: string | undefined): string {
  if (d.state === "future") return "not yet"
  if (partnerName !== undefined) {
    return `You ${formatLeiWhole(d.mine ?? 0)} · ${partnerName} ${formatLeiWhole(d.partner ?? 0)}`
  }
  return `${formatLei(d.spent)} lei spent`
}

function outcomeText(d: Cell): string {
  if (d.state === "future") return `${formatLeiWhole(d.limit)} to spend`
  if (d.over) return `${formatLei(d.left)} over`
  return `${formatLei(d.left)} ${d.state === "today" ? "left" : "under"}`
}

function columnLabel(d: Cell, partnerName: string | undefined): string {
  const day = longDate(d.date)
  if (d.state === "future") return `${day}, not yet`
  const split =
    partnerName !== undefined
      ? `, you ${formatLei(d.mine ?? 0)}, ${partnerName} ${formatLei(d.partner ?? 0)}`
      : ""
  const verdict = d.over ? `${formatLei(d.left)} over the limit` : `${formatLei(d.left)} under`
  return `${day}, ${formatLei(d.spent)} lei spent${split}, ${verdict}`
}
