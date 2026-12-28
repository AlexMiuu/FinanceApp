import { useMemo, useState } from "react"
import {
  CATEGORY_KEYS,
  CATEGORY_LABEL,
  accountBalance,
  addDays,
  formatLei,
  formatLeiWhole,
  leftToday,
  ownShare,
  parseAmount,
  pressKey,
  suggestCategory,
  type Bani,
  type CategoryKey,
  type Expense,
  type ISODate,
} from "@/domain"
import { cn } from "@/lib/utils"
import { useStore, type ExpenseDraft } from "@/app/store"
import { useDerived } from "@/app/selectors"
import { repeatChips } from "@/app/repeatChips"
import { useUndoToast } from "@/ui/Toast"
import { Sheet } from "@/ui/Sheet"
import { Button } from "@/ui/Button"
import { Chip, Segment } from "@/ui/Chip"
import { Disclosure, Overline, TextField } from "@/ui/Field"
import { CloseIcon, ImportIcon } from "@/ui/icons"
import { shortDate } from "@/app/dates"

/**
 * Add an expense in two taps: the amount is focused on open, and the primary
 * button is the second tap. Name, category, split, day and repeat are all
 * optional and stay out of the way.
 *
 * There is no "are you sure" at any size of amount (OPEN-QUESTIONS #6): the hint
 * above the button already says what the entry does to today, and the toast that
 * follows carries Undo.
 */

type Kind = "expense" | "income"

type Props = {
  onClose: () => void
  onOpenImport: () => void
  /** Set to reuse this screen for editing an entry (OPEN-QUESTIONS #11). */
  editing?: Expense | null
  splitDefault?: boolean
}

export function AddOverlay({ open, ...props }: Props & { open: boolean }) {
  return (
    <Sheet open={open} onClose={props.onClose} labelledBy="add-title" variant="panel">
      {/* Mounted only while open, so every open starts from a clean form. */}
      <AddForm {...props} />
    </Sheet>
  )
}

/** Every character goes through the domain's keypad rule, so the field can only
 *  hold what the domain accepts: 5 integer digits, 2 decimals, one comma. */
function sanitiseAmount(typed: string): string {
  let out = ""
  for (const ch of typed.replace(/\./g, ",")) out = pressKey(out, ch)
  return out
}

const asInput = (amount: Bani) => String(amount / 100).replace(".", ",")

const outlineDisc =
  "grid size-target flex-none place-items-center rounded-pill border-[1.5px] border-edge text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"

function AddForm({ onClose, onOpenImport, editing, splitDefault = false }: Props) {
  const { data, actions } = useStore()
  const d = useDerived()
  const toast = useUndoToast()

  const [kind, setKind] = useState<Kind>("expense")
  const [amount, setAmount] = useState(editing ? asInput(editing.amount) : "")
  const [name, setName] = useState(editing?.name ?? "")
  const [category, setCategory] = useState<CategoryKey | null>(editing?.category ?? null)
  const [split, setSplit] = useState(editing?.shared ?? splitDefault)
  const [date, setDate] = useState<ISODate>(editing?.date ?? d.today)
  const [repeat, setRepeat] = useState(false)
  const [dayOpen, setDayOpen] = useState(false)
  const [otherDay, setOtherDay] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)

  const income = kind === "income"
  const value = parseAmount(amount)
  const suggested = suggestCategory(name)
  const chosen: CategoryKey = category ?? suggested ?? "food"
  const canSplit = !income && !editing && (data.sharing === "active" || data.sharing === "joined")
  const splitting = canSplit && split
  const pastDay = date < d.today

  // What this entry does to today, before the user commits to it.
  const probe: Expense = {
    id: "__probe",
    date,
    name: "probe",
    category: chosen,
    amount: value,
    // An edit keeps the split the entry already has.
    ...(editing?.shared
      ? { shared: true, paidBy: editing.paidBy ?? ("me" as const) }
      : splitting
        ? { shared: true, paidBy: "me" as const }
        : {}),
  }
  const others = editing ? data.personal.filter((e) => e.id !== editing.id) : data.personal
  const todayAfter = !income && !pastDay && value > 0 ? leftToday([...others, probe], data.limitHistory, d.today) : d.leftToday
  const pushesOver = !income && !pastDay && value > 0 && todayAfter < 0

  const again = useMemo(() => repeatChips(data.personal, data.today), [data.personal, data.today])

  function hint(): string {
    if (income) {
      if (value === 0) return "Money coming in. It does not change your limit."
      const after = accountBalance(d.account, [], [{ id: "__probe", date, name: "probe", amount: value }])
      return `Your account becomes ${formatLeiWhole(after)} lei`
    }
    const standing = d.leftToday >= 0 ? "left" : "over"
    if (pastDay) return `Today stays at ${formatLeiWhole(d.leftToday)} ${standing}.`
    if (value === 0) {
      return splitting ? "Only your half counts toward today" : `${formatLeiWhole(d.leftToday)} lei ${standing} today`
    }
    if (todayAfter < 0) return `${formatLei(todayAfter)} lei over today. It slips into your ghost balance.`
    const half = splitting ? `Your half is ${formatLei(ownShare(probe))}. ` : ""
    return `${half}Leaves ${formatLei(todayAfter)} lei today`
  }

  function submit() {
    if (value <= 0) return

    if (income) {
      const undo = actions.addIncome(name.trim() || "Income", value, date)
      onClose()
      toast(`Income added: ${formatLei(value)} lei`, undo, "Income removed")
      return
    }

    const draft: ExpenseDraft = {
      date,
      name: name.trim() || CATEGORY_LABEL[chosen],
      category: chosen,
      amount: value,
      shared: splitting,
      repeats: repeat,
    }

    if (editing) {
      const undo = actions.editExpense(editing.id, draft)
      onClose()
      toast(`Saved ${draft.name}, ${formatLei(value)} lei`, undo, "Change undone")
      return
    }

    const { expense, undo } = actions.addExpense(draft)
    onClose()
    toast(
      `Added ${formatLei(value)} lei · ${CATEGORY_LABEL[chosen]}${splitting ? `, split with ${data.partnerName}` : ""}`,
      undo,
      `Removed ${expense.name}`
    )
  }

  const dayLabel = date === d.today ? "Today" : shortDate(date)

  return (
    <form
      className="flex min-h-full flex-1 flex-col gap-ar-4 px-ar-4 pt-ar-4 pb-ar-5"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <header className="flex flex-col gap-ar-2">
        {/* TODO(decision #14): "entries ever added + 1". */}
        <Overline id="add-title">
          {editing ? "Edit entry" : `New entry · No. ${String(data.entriesEver + 1).padStart(3, "0")}`}
        </Overline>
        <div className="flex items-center gap-ar-2">
          {editing ? (
            <span className="flex-1" />
          ) : (
            <>
              <Segment
                label="Went out or came in"
                value={kind}
                onChange={setKind}
                options={[
                  { value: "expense", label: "Went out" },
                  { value: "income", label: "Came in" },
                ]}
                className="min-w-0 flex-1"
              />
              <button type="button" aria-label="Import expenses" onClick={onOpenImport} className={outlineDisc}>
                <ImportIcon />
              </button>
            </>
          )}
          <button type="button" aria-label="Close" onClick={onClose} className={outlineDisc}>
            <CloseIcon />
          </button>
        </div>
      </header>

      {/* A plain field with the device's own numeric keypad, not a custom pad. */}
      <div className="flex items-end gap-ar-3 border-b-2 border-ink focus-within:border-accent">
        <input
          data-autofocus
          aria-label="Amount in lei"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={amount}
          onChange={(e) => setAmount(sanitiseAmount(e.target.value))}
          className={cn(
            "w-full min-w-0 flex-1 bg-transparent font-display text-amount-input tabular-nums outline-none placeholder:text-ink-muted",
            pushesOver ? "text-over-text" : "text-ink"
          )}
        />
        <span className="pb-ar-3 text-unit-input text-ink-muted">lei</span>
      </div>

      <TextField
        label="What was it"
        hint="optional"
        placeholder={income ? "Salary, refund, gift…" : "Mega Image, coffee, Bolt…"}
        autoComplete="off"
        maxLength={60}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      {!income && (
        <div className="flex flex-wrap gap-ar-2">
          <Chip
            suggestion
            aria-expanded={pickerOpen}
            aria-label={`${CATEGORY_LABEL[chosen]}${category === null && suggested ? ", suggested" : ""}. Change category`}
            onClick={() => setPickerOpen((v) => !v)}
          >
            <strong className="font-bold">{CATEGORY_LABEL[chosen]}</strong>
            <span className="text-caption">change</span>
          </Chip>
          {canSplit && (
            <Chip pressed={split} onClick={() => setSplit((v) => !v)}>
              Split with {data.partnerName}
            </Chip>
          )}
        </div>
      )}

      {!income && pickerOpen && (
        <ul aria-label="Pick a category" className="flex flex-wrap gap-ar-2">
          {CATEGORY_KEYS.map((key) => (
            <li key={key}>
              <Chip
                pressed={chosen === key}
                onClick={() => {
                  setCategory(key)
                  setPickerOpen(false)
                }}
              >
                {CATEGORY_LABEL[key]}
              </Chip>
            </li>
          ))}
        </ul>
      )}

      {!income && !editing && again.length > 0 && (
        <div className="flex flex-col gap-ar-2">
          <Overline id="again-title">Again</Overline>
          {/* Bleeds to the screen edge on phone so the row can scroll sideways. */}
          <ul aria-labelledby="again-title" className="-mx-ar-4 flex gap-ar-2 overflow-x-auto px-ar-4 py-[3px] desktop:flex-wrap">
            {again.map((chip) => (
              <li key={chip.name}>
                <Chip
                  soft
                  onClick={() => {
                    setName(chip.name)
                    setAmount(asInput(chip.amount))
                    setCategory(chip.category)
                  }}
                >
                  {chip.name} {formatLei(chip.amount)}
                </Chip>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Disclosure label="Day and repeat" value={dayLabel} open={dayOpen} onToggle={() => setDayOpen((v) => !v)}>
        <div className="flex flex-col gap-ar-3">
          <div role="group" aria-label="Which day" className="flex flex-wrap gap-ar-2">
            {[0, -1, -2].map((offset) => {
              const day = addDays(d.today, offset)
              return (
                <Chip
                  key={day}
                  pressed={!otherDay && date === day}
                  onClick={() => {
                    setDate(day)
                    setOtherDay(false)
                  }}
                >
                  {offset === 0 ? "Today" : offset === -1 ? "Yesterday" : shortDate(day)}
                </Chip>
              )
            })}
            <Chip pressed={otherDay} onClick={() => setOtherDay(true)}>
              Other day
            </Chip>
          </div>
          {otherDay && (
            <TextField
              label="Date"
              type="date"
              max={d.today}
              value={date}
              onChange={(e) => {
                const next = e.target.value
                if (next && next <= d.today) setDate(next)
              }}
            />
          )}
          {!income && (
            <label className="flex min-h-target items-center gap-ar-3 text-body-strong text-ink">
              <input
                type="checkbox"
                checked={repeat}
                onChange={(e) => setRepeat(e.target.checked)}
                className="size-[24px] accent-block-ok focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
              />
              Repeat every month
            </label>
          )}
        </div>
      </Disclosure>

      {!editing && (
        <button
          type="button"
          onClick={onOpenImport}
          className="flex min-h-cta flex-wrap items-center justify-center gap-x-ar-3 rounded-control border-[1.5px] border-edge px-ar-3 py-ar-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <ImportIcon size={20} />
          <span className="text-body-strong text-ink">Import expenses</span>
          <span className="text-caption text-ink-muted">CSV or PDF statement</span>
        </button>
      )}

      <div className="sticky bottom-0 mt-auto flex flex-col gap-ar-3 bg-page pt-ar-3">
        <p
          aria-live="polite"
          className={cn("text-center text-body-strong", pushesOver ? "text-over-text" : "text-ink")}
        >
          {hint()}
        </p>
        {value > 0 ? (
          <Button full type="submit">
            {editing
              ? "Save changes"
              : income
                ? "Add income"
                : `Add ${formatLei(value)} lei${splitting ? ", split" : ""}`}
          </Button>
        ) : (
          <Button full inactive>
            Enter an amount
          </Button>
        )}
      </div>
    </form>
  )
}
