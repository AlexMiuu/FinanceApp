import { useState } from "react"
import {
  GOOD_WEEK_DAYS,
  LIMIT_MAX,
  LIMIT_MIN,
  LIMIT_STEP,
  formatLeiWhole,
  isGoodWeek,
  lei,
  nextMonday,
  scheduleLimit,
  type Bani,
} from "@/domain"
import { cn } from "@/lib/utils"
import { useStore, type Target } from "@/app/store"
import { useDerived } from "@/app/selectors"
import { useUndoToast } from "@/ui/Toast"
import { Amount, Card, DisplayHeading, ProgressBar, Stamp } from "@/ui/Card"
import { Button } from "@/ui/Button"
import { TextField } from "@/ui/Field"
import { MinusIcon, PlusIcon } from "@/ui/icons"
import { longDate, monthShort, shortDate, startsIn, weekdayLetter } from "@/app/dates"

/**
 * Goals: the daily limit, the habit it builds, and what the kept money is for.
 *
 * The limit changes once a week and only from the next Monday, so nothing on
 * this screen ever says "now". Past days keep the limit they had.
 */
export function GoalsScreen() {
  const d = useDerived()

  return (
    <div className="flex flex-col gap-ar-3 px-ar-4 desktop:px-0">
      <section aria-labelledby="limit-title" className="pb-ar-2">
        <h2 id="limit-title" className="text-heading text-ink">
          Daily limit this week
        </h2>
        <Amount value={d.limitToday} size="page" className="mt-ar-1" />
        <p className="mt-ar-1 text-note text-ink-muted">{formatLeiWhole(d.limitToday * 7)} lei a week</p>
      </section>

      <ChangeLimit />
      <GoodWeeks />
      <Targets />
    </div>
  )
}

const stepper =
  "grid h-[52px] w-[52px] flex-none place-items-center rounded-control border-[1.5px] border-edge text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"

function ChangeLimit() {
  const { data, actions } = useStore()
  const d = useDerived()
  const toast = useUndoToast()

  const current = d.limitToday
  const pending = data.pendingLimit
  const planned = pending?.perDay ?? current
  const effective = nextMonday(d.today)

  const [draft, setDraft] = useState<Bani>(planned)
  // Undo changes what is planned from outside this form, so follow it when it moves.
  const [seen, setSeen] = useState(planned)
  if (seen !== planned) {
    setSeen(planned)
    setDraft(planned)
  }

  const valid = draft >= LIMIT_MIN && draft <= LIMIT_MAX
  const dirty = draft !== planned
  const change = draft - current
  const status =
    change === 0
      ? "Stays the same"
      : `${formatLeiWhole(change)} lei ${change < 0 ? "less" : "more"} each day, ${dirty ? "not saved yet" : "scheduled"}`

  function save() {
    const result = scheduleLimit(current, draft, d.today)
    if (!result.ok) return
    const undo = actions.scheduleLimitChange(result.pending)
    toast(
      result.pending
        ? `${formatLeiWhole(result.pending.perDay)} lei a day starts ${shortDate(result.pending.from)}`
        : `Next week stays at ${formatLeiWhole(current)} lei a day`,
      undo,
      "Limit change undone"
    )
  }

  return (
    <Card aria-labelledby="change-title">
      <DisplayHeading id="change-title">Change it</DisplayHeading>
      <p className="mt-ar-3 text-body-strong font-bold text-ink">From {shortDate(effective)}</p>
      <p aria-live="polite" className={cn("text-note", change === 0 ? "text-ink-muted" : "font-semibold text-ink")}>
        {status}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (valid && dirty) save()
        }}
      >
        <div className="mt-ar-3 flex items-center gap-ar-3">
          <button
            type="button"
            aria-label="Lower the daily limit by 10 lei"
            onClick={() => setDraft(Math.max(LIMIT_MIN, draft - LIMIT_STEP))}
            className={stepper}
          >
            <MinusIcon size={20} />
          </button>
          <input
            inputMode="numeric"
            aria-label="Daily limit in lei"
            aria-invalid={!valid || undefined}
            value={draft === 0 ? "" : Math.round(draft / 100)}
            onChange={(e) => setDraft(lei(Number(e.target.value.replace(/\D/g, "").slice(0, 4))))}
            className="w-full min-w-0 flex-1 border-b-2 border-edge bg-transparent text-center font-display text-amount-step text-ink tabular-nums outline-none focus:border-accent"
          />
          <button
            type="button"
            aria-label="Raise the daily limit by 10 lei"
            onClick={() => setDraft(Math.min(LIMIT_MAX, draft + LIMIT_STEP))}
            className={stepper}
          >
            <PlusIcon size={20} />
          </button>
        </div>
        <p className="mt-ar-1 text-center text-note text-ink-muted">lei a day</p>

        <p className="mt-ar-3 text-body text-ink-muted">
          So far this month you have averaged {formatLeiWhole(d.averagePerDay)} lei a day, and {d.monthDaysUnder} of{" "}
          {d.monthDaysElapsed} days were under your limit. Your limit changes once a week, on Monday, so each amount
          gets seven days to become a habit.
        </p>

        {!valid ? (
          <Button full inactive className="mt-ar-4">
            Enter 50 to 2 000
          </Button>
        ) : (
          dirty && (
            <Button full type="submit" className="mt-ar-4">
              {change === 0 ? `Keep ${formatLeiWhole(current)} next week` : `Schedule ${formatLeiWhole(draft)}`}
            </Button>
          )
        )}
      </form>

      {pending && !dirty && (
        <div className="mt-ar-4 flex flex-col gap-ar-2">
          <p className="text-body text-ink">
            Starts {startsIn(pending.from, d.today)}. Until then your limit stays at {formatLeiWhole(current)}.
          </p>
          <Button
            variant="secondary"
            full
            onClick={() => {
              const undo = actions.scheduleLimitChange(null)
              toast(`Change cancelled. Next week stays at ${formatLeiWhole(current)}`, undo, "Change restored")
            }}
          >
            Cancel change
          </Button>
        </div>
      )}
    </Card>
  )
}

function GoodWeeks() {
  const d = useDerived()
  const { days, daysUnder, daysElapsed } = d.week
  const good = isGoodWeek(daysUnder)
  const toGo = Math.max(0, GOOD_WEEK_DAYS - daysUnder)
  const first = days[0].date
  const last = days[days.length - 1].date

  return (
    <Card aria-labelledby="weeks-title">
      <DisplayHeading id="weeks-title">Good weeks</DisplayHeading>
      <p className="mt-ar-2 text-body-strong text-ink">
        A good week is {GOOD_WEEK_DAYS} or more days under your limit.
      </p>

      <div className="mt-ar-4 flex items-start justify-between gap-ar-3">
        <div>
          <h3 className="text-body-strong text-ink">
            This week, {Number(first.slice(8))} to {Number(last.slice(8))} {monthShort(last)}
          </h3>
          <p className="text-note text-ink-muted">
            {daysUnder} of {daysElapsed} days under so far
          </p>
        </div>
        {good ? <Stamp>Good week</Stamp> : <p className="text-note text-ink-muted">{toGo} to go</p>}
      </div>

      <ul className="mt-ar-3 grid grid-cols-7 gap-ar-1">
        {days.map((day) => {
          const verdict = day.state === "future" ? "not yet" : day.over ? "over the limit" : "under the limit"
          return (
            <li key={day.date} className="flex flex-col items-center gap-ar-1">
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-[34px] place-items-center rounded-pill text-body-strong font-bold",
                  day.state === "future"
                    ? "border-2 border-dotted border-edge"
                    : day.over
                      ? "bg-accent-over text-page"
                      : "bg-accent text-page"
                )}
              >
                {day.state === "future" ? "" : day.over ? "!" : "✓"}
              </span>
              <span aria-hidden="true" className="text-caption text-ink-muted">
                {weekdayLetter(day.date)}
              </span>
              <span className="sr-only">
                {longDate(day.date)}, {verdict}
              </span>
            </li>
          )
        })}
      </ul>

      <p className="mt-ar-3 text-note text-ink-muted">
        {good
          ? "On track for a good week. It is stamped on Sunday night, once the week is complete."
          : `Five days under the limit makes a good week. ${toGo} to go.`}
      </p>
      {/* TODO(decision #9): "3 of the last 5" and the past weeks need a history
          endpoint. Until there is one, this week is all Argali can honestly show. */}
      <p className="mt-ar-1 text-caption text-ink-muted">Earlier weeks appear once Argali has a history to show.</p>
    </Card>
  )
}

function Targets() {
  const { data, actions } = useStore()
  const d = useDerived()
  const toast = useUndoToast()
  const [adding, setAdding] = useState(false)

  return (
    <Card aria-labelledby="targets-title">
      <DisplayHeading id="targets-title">Saving for</DisplayHeading>
      <ul className="mt-ar-3 flex flex-col gap-ar-5">
        {data.targets.map((target) => (
          <TargetRow key={target.id} target={target} available={d.availableToPutAside} />
        ))}
      </ul>

      <p className="mt-ar-4 text-note text-ink-muted">
        You have kept {formatLeiWhole(d.ghost.kept)} lei under your limit this month
        {data.putAside > 0 && ` and put ${formatLeiWhole(data.putAside)} of it aside`}. Money you put aside comes from
        what you kept. It does not count as spending.
      </p>

      {adding ? (
        <NewTarget
          onCancel={() => setAdding(false)}
          onCreate={(name, total) => {
            const undo = actions.addTarget(name, total)
            setAdding(false)
            toast(`Added the target ${name}`, undo, "Target removed")
          }}
        />
      ) : (
        <Button variant="secondary" full className="mt-ar-4" onClick={() => setAdding(true)}>
          New target
        </Button>
      )}
    </Card>
  )
}

function TargetRow({ target, available }: { target: Target; available: Bani }) {
  const { actions } = useStore()
  const toast = useUndoToast()
  const needs = Math.max(0, target.total - target.saved)
  /** Null while the amount field is closed. */
  const [typed, setTyped] = useState<string | null>(null)
  const amount = lei(Number(typed || 0))

  const error =
    amount > available
      ? `That is more than the ${formatLeiWhole(available)} lei you have kept and not yet put aside.`
      : amount > needs
        ? `This target only needs ${formatLeiWhole(needs)} lei more.`
        : undefined
  const ready = amount > 0 && !error

  return (
    <li>
      <div className="flex flex-wrap items-baseline justify-between gap-x-ar-3">
        <h3 className="text-body-strong text-ink">{target.name}</h3>
        <p className="text-note text-ink-muted tabular-nums">
          {formatLeiWhole(target.saved)} of {formatLeiWhole(target.total)} lei
        </p>
      </div>
      <ProgressBar value={target.saved} max={target.total} className="mt-ar-2" />
      <p className="mt-ar-2 text-note text-ink-muted">
        {needs > 0 ? `${formatLeiWhole(needs)} lei to go` : "Reached"}
      </p>

      {typed !== null ? (
        <form
          className="mt-ar-3 flex flex-col gap-ar-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!ready) return
            const undo = actions.putAsideFor(target.id, amount)
            setTyped(null)
            toast(
              `Put ${formatLeiWhole(amount)} lei aside for ${target.name}`,
              undo,
              `Took ${formatLeiWhole(amount)} lei back`
            )
          }}
        >
          <TextField
            label={`Amount to put aside for ${target.name}, in lei`}
            inputMode="numeric"
            autoFocus
            value={typed}
            error={error}
            onChange={(e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, 5))}
          />
          <div className="flex gap-ar-2">
            <Button type="submit" inactive={!ready}>
              Put aside
            </Button>
            <Button variant="secondary" className="min-h-cta" onClick={() => setTyped(null)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        needs > 0 && (
          <Button
            variant="secondary"
            className="mt-ar-2"
            onClick={() =>
              setTyped(String(Math.max(0, Math.floor(Math.min(lei(50), needs, available) / 100))))
            }
          >
            Put money aside
          </Button>
        )
      )}
    </li>
  )
}

function NewTarget({ onCreate, onCancel }: { onCreate: (name: string, total: Bani) => void; onCancel: () => void }) {
  const [name, setName] = useState("")
  const [total, setTotal] = useState("")
  const amount = lei(Number(total || 0))
  const trimmed = name.trim()
  const ready = trimmed.length > 0 && amount >= lei(50)

  return (
    <form
      className="mt-ar-4 flex flex-col gap-ar-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onCreate(trimmed, amount)
      }}
    >
      <TextField
        label="What are you saving for"
        maxLength={30}
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label="Total, in lei"
        inputMode="numeric"
        value={total}
        onChange={(e) => setTotal(e.target.value.replace(/\D/g, "").slice(0, 6))}
      />
      <Button full type="submit" inactive={!ready}>
        {!trimmed ? "Give it a name" : amount < lei(50) ? "Enter 50 lei or more" : `Add ${trimmed}`}
      </Button>
      <Button variant="secondary" full onClick={onCancel}>
        Cancel
      </Button>
    </form>
  )
}
