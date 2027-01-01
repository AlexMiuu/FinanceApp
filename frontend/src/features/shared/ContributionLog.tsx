import { useEffect, useMemo, useState } from "react"
import {
  addDays,
  bucketTotals,
  chartScale,
  isCurrentPeriod,
  localDateOf,
  periodBuckets,
  periodRange,
  periodSummary,
  shiftPeriod,
  type BucketTotal,
  type ISODate,
  type LoggedContribution,
  type Period,
} from "@/domain"
import { monthName, monthShort, shortDate, weekdayLetter } from "@/app/dates"
import type { Contribution, SharedGoal } from "@/lib/sharingApi"
import { cn } from "@/lib/utils"
import { Card } from "@/ui/Card"
import { Choices, Segment } from "@/ui/Chip"
import { IconButton } from "@/ui/Button"
import { BackIcon, ChevronRightIcon } from "@/ui/icons"
import { Avatar } from "@/ui/Avatar"
import { useUndoToast } from "@/ui/Toast"
import { useMe } from "@/app/me"
import { useSharing } from "./SharingProvider"
import { FOCUS, MINE_FILL, PARTNER_FILL, PeopleKey, SectionHeading } from "./parts"
import { leiText } from "./copy"

/**
 * The contribution log: every amount either person put into or took out of a shared goal, by
 * week, month or year. The chart answers "who put in how much, when" at a glance; the list under it
 * is the record, line by line. Reversed entries stay on it, marked, because nothing is erased.
 */

const PERIODS: Array<{ value: Period; label: string }> = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
]

const NOUN: Record<Period, string> = { week: "week", month: "month", year: "year" }

function periodTitle(period: Period, anchor: ISODate, today: ISODate): string {
  const { from, to } = periodRange(period, anchor)
  const current = isCurrentPeriod(period, anchor, today)
  if (period === "year") return current ? `This year, ${from.slice(0, 4)}` : from.slice(0, 4)
  if (period === "month") return current ? `This month, ${monthName(from)}` : `${monthName(from)} ${from.slice(0, 4)}`
  const range = `${shortDate(from)} to ${shortDate(addDays(to, -1))}`
  return current ? `This week, ${range}` : range
}

/** Axis labels: every day of a week, every seventh day of a month, every month of a year. */
function axisLabel(period: Period, bucket: BucketTotal, index: number): string {
  if (period === "week") return weekdayLetter(bucket.from)
  if (period === "year") return monthShort(bucket.from).slice(0, 1)
  return index % 7 === 0 ? String(Number(bucket.from.slice(8))) : ""
}

export function ContributionLog({ goals, partner }: { goals: SharedGoal[]; partner: string }) {
  const { backend, today, version, run } = useSharing()
  const me = useMe()
  const toast = useUndoToast()
  const [period, setPeriod] = useState<Period>("month")
  const [anchor, setAnchor] = useState<ISODate>(today)
  const [goalId, setGoalId] = useState<string>("all")
  const [entries, setEntries] = useState<Contribution[] | null>(null)
  const [failed, setFailed] = useState(false)

  const range = periodRange(period, anchor)
  const atPresent = isCurrentPeriod(period, anchor, today)

  useEffect(() => {
    let live = true
    setFailed(false)
    backend
      .contributions(range.from, range.to, goalId === "all" ? null : goalId)
      .then((found) => live && setEntries(found))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [backend, range.from, range.to, goalId, version])

  // A reversal and the entry it cancels are a correction, not money moving: both stay in the written
  // log, marked, but neither is drawn or counted, wherever in time each of them falls.
  const logged = useMemo<LoggedContribution[]>(
    () =>
      (entries ?? [])
        .filter((e) => e.kind !== "REVERSAL" && !e.reversed)
        .map((e) => ({ on: localDateOf(e.createdAt), mine: e.mine, signed: e.signedAmount })),
    [entries]
  )
  const corrections = (entries ?? []).some((e) => e.kind === "REVERSAL" || e.reversed)
  const buckets = useMemo(() => bucketTotals(logged, periodBuckets(period, anchor)), [logged, period, anchor])
  const scale = chartScale(buckets)
  const summary = periodSummary(logged)
  const anyOut = summary.totalOut > 0

  const title = periodTitle(period, anchor, today)
  const chartLabel =
    summary.entries === 0
      ? `${title}: nothing went in or out.`
      : `${title}: you put in ${leiText(summary.mineNet)} net, ${partner} ${leiText(summary.partnerNet)} net. ` +
        `${leiText(summary.totalIn)} went in${anyOut ? `, ${leiText(summary.totalOut)} came out` : ""}.`

  function reverse(e: Contribution) {
    void run(() => backend.reverse(e.goalId, e.id)).then((ok) => {
      if (ok) toast(`Reversed ${leiText(e.amount)} for ${e.goalName}`)
    })
  }

  const byDay = groupByDay(entries ?? [])

  return (
    <Card aria-labelledby="contribution-log-title">
      <SectionHeading id="contribution-log-title">Contribution log</SectionHeading>
      <p className="mt-ar-1 text-note text-ink-muted">Every amount put into or taken out of a shared goal.</p>

      <div className="mt-ar-3 flex flex-col gap-ar-3">
        <Segment
          label="Show by"
          options={PERIODS}
          value={period}
          onChange={(next) => {
            setPeriod(next)
            setAnchor(today)
          }}
        />
        <div className="flex items-center justify-between gap-ar-2">
          <IconButton label={`Previous ${NOUN[period]}`} onClick={() => setAnchor(shiftPeriod(period, anchor, -1))}>
            <BackIcon />
          </IconButton>
          <p className="min-w-0 flex-1 text-center text-body-strong text-ink" aria-live="polite">
            {title}
          </p>
          <IconButton
            label={`Next ${NOUN[period]}`}
            onClick={() => !atPresent && setAnchor(shiftPeriod(period, anchor, 1))}
            aria-disabled={atPresent || undefined}
            className={cn(atPresent && "opacity-40")}
          >
            <ChevronRightIcon />
          </IconButton>
        </div>
        {goals.length > 1 && (
          <Choices
            label="Which goal"
            value={goalId}
            onChange={setGoalId}
            options={[{ value: "all", label: "All goals" }, ...goals.map((g) => ({ value: g.id, label: g.name }))]}
          />
        )}
      </div>

      <figure className="mt-ar-4">
        <Chart buckets={buckets} scale={scale} period={period} label={chartLabel} anyOut={anyOut} />
        <figcaption className="mt-ar-3 flex flex-col gap-ar-2">
          <PeopleKey partner={partner} />
          {corrections && (
            <p className="text-caption text-ink-muted">Reversed entries are in the list but not in the chart or the totals.</p>
          )}
          {summary.entries > 0 && (
            <dl className="grid grid-cols-2 gap-ar-3">
              <Figure label="You, net" value={summary.mineNet} />
              <Figure label={`${partner}, net`} value={summary.partnerNet} />
              <Figure label="Went in" value={summary.totalIn} muted />
              <Figure label="Came out" value={summary.totalOut} muted />
            </dl>
          )}
        </figcaption>
      </figure>

      <div className="mt-ar-4" aria-live="polite" aria-busy={entries === null || undefined}>
        {failed ? (
          <p className="text-note text-over-text">The log did not load. It tries again in a moment.</p>
        ) : entries === null ? (
          <p className="text-note text-ink-muted">Loading the log…</p>
        ) : entries.length === 0 ? (
          <p className="text-note text-ink-muted">Nothing went in or out this {NOUN[period]}.</p>
        ) : (
          <ol className="flex flex-col gap-ar-3">
            {byDay.map(([day, list]) => (
              <li key={day}>
                <h3 className="text-overline uppercase text-ink-muted">{shortDate(day)}</h3>
                <ul className="mt-ar-1 flex flex-col">
                  {list.map((e) => (
                    <LogRow key={e.id} entry={e} me={me.name} partner={partner} onReverse={() => reverse(e)} />
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  )
}

function Figure({ label, value, muted = false }: { label: string; value: number; muted?: boolean }) {
  return (
    <div>
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className={cn("font-display text-amount-row tabular-nums", muted ? "text-ink-muted" : "text-ink")}>
        {value < 0 ? "−" : ""}
        {leiText(Math.abs(value))}
      </dd>
    </div>
  )
}

/**
 * Bars per day (week, month) or month (year). Money in stacks up from the line, money out hangs
 * below it, hatched. One picture, named for screen readers by the same summary the figures show.
 */
function Chart({
  buckets,
  scale,
  period,
  label,
  anyOut,
}: {
  buckets: BucketTotal[]
  scale: number
  period: Period
  label: string
  anyOut: boolean
}) {
  const pct = (v: number) => `${(v / scale) * 100}%`
  const gap = period === "month" ? "gap-[2px]" : "gap-ar-2"
  return (
    <div role="img" aria-label={label}>
      <div className={cn("flex h-[120px] items-end", gap)}>
        {buckets.map((b) => (
          <div key={b.key} className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <div className="flex flex-col justify-end overflow-hidden rounded-t-[4px]" style={{ height: pct(b.mineIn + b.partnerIn) }}>
              <span className={cn("block", PARTNER_FILL)} style={{ height: `${(b.partnerIn / Math.max(1, b.mineIn + b.partnerIn)) * 100}%` }} />
              <span className={cn("block", MINE_FILL)} style={{ height: `${(b.mineIn / Math.max(1, b.mineIn + b.partnerIn)) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="h-[2px] bg-edge" />
      {anyOut && (
        <div className={cn("flex h-[48px] items-start", gap)}>
          {buckets.map((b) => (
            <div key={b.key} className="flex h-full min-w-0 flex-1 flex-col">
              {/* Same lei per pixel as above: this strip is 48px against the 120px above, so 120/48 = 2.5. */}
              <div
                className="flex flex-col overflow-hidden rounded-b-[4px]"
                style={{ height: `${Math.min(100, ((b.mineOut + b.partnerOut) / scale) * 250)}%` }}
              >
                <span className="ar-stripes block border-x-2 border-block-ok" style={{ height: `${(b.mineOut / Math.max(1, b.mineOut + b.partnerOut)) * 100}%` }} />
                <span className="ar-stripes block border-x-2 border-ink" style={{ height: `${(b.partnerOut / Math.max(1, b.mineOut + b.partnerOut)) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
      <div className={cn("mt-ar-1 flex", gap)} aria-hidden="true">
        {buckets.map((b, i) => (
          <span key={b.key} className="min-w-0 flex-1 text-center text-caption text-ink-muted">
            {axisLabel(period, b, i)}
          </span>
        ))}
      </div>
      {anyOut && <p className="mt-ar-1 text-caption text-ink-muted">Below the line, hatched: money taken out.</p>}
    </div>
  )
}

function LogRow({
  entry: e,
  me,
  partner,
  onReverse,
}: {
  entry: Contribution
  me: string
  partner: string
  onReverse: () => void
}) {
  const who = e.mine ? "You" : e.by.name || partner
  const sentence =
    e.kind === "DEPOSIT"
      ? `${who} put ${leiText(e.amount)} into ${e.goalName}`
      : e.kind === "WITHDRAWAL"
        ? `${who} took ${leiText(e.amount)} out of ${e.goalName}`
        : `${who} reversed an entry of ${leiText(e.amount)} in ${e.goalName}`
  const canReverse = e.mine && e.kind !== "REVERSAL" && !e.reversed
  return (
    <li className="flex min-h-row items-center gap-ar-3 py-ar-1">
      <Avatar name={e.mine ? me : partner} size={32} variant={e.mine ? "filled" : "outline"} />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-body text-ink", e.reversed && "text-ink-muted line-through")}>{sentence}</span>
        <span className="block text-caption text-ink-muted">
          {timeOf(e.createdAt)}
          {e.note ? ` · ${e.note}` : ""}
          {e.reversed ? " · reversed" : ""}
        </span>
      </span>
      <span
        className={cn(
          "flex-none font-display text-amount-row tabular-nums",
          e.reversed ? "text-ink-muted line-through" : e.signedAmount < 0 ? "text-ink-muted" : "text-ink"
        )}
      >
        {e.signedAmount < 0 ? "−" : "+"}
        {leiText(Math.abs(e.signedAmount))}
      </span>
      {canReverse && (
        <button
          type="button"
          onClick={onReverse}
          aria-label={`Reverse ${sentence.replace(/^You /, "your ")}`}
          className={cn("min-h-target flex-none rounded-pill px-ar-2 text-caption font-semibold text-accent underline", FOCUS)}
        >
          Reverse
        </button>
      )}
    </li>
  )
}

function groupByDay(entries: Contribution[]): Array<[ISODate, Contribution[]]> {
  const days = new Map<ISODate, Contribution[]>()
  for (const e of entries) {
    const day = localDateOf(e.createdAt)
    days.set(day, [...(days.get(day) ?? []), e])
  }
  return [...days.entries()]
}

const timeOf = (instant: string) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" }).format(new Date(instant))
