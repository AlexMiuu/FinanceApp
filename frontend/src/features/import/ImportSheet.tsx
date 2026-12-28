import { useRef, useState } from "react"
import {
  CATEGORY_KEYS,
  CATEGORY_LABEL,
  duplicateOf,
  flagRows,
  formatLei,
  formatLeiWhole,
  heroNumber,
  importEffect,
  lei,
  type Expense,
  type StatementRow,
} from "@/domain"
import { STATEMENT } from "@/domain/fixtures/november"
import { cn } from "@/lib/utils"
import { useStore } from "@/app/store"
import { parseCsv } from "@/app/parseCsv"
import { useUndoToast } from "@/ui/Toast"
import { Sheet } from "@/ui/Sheet"
import { Button, IconButton } from "@/ui/Button"
import { Checkbox } from "@/ui/Field"
import { BackIcon, CheckIcon, ChevronDownIcon, CloseIcon, ImportIcon } from "@/ui/icons"
import { monthShort, shortDate, weekdayShort } from "@/app/dates"

/**
 * Import a statement: pick a file, check the list, then add.
 *
 * Nothing is saved until the list is confirmed — the rows live in this component
 * until the user presses the button, and the file itself never leaves the
 * browser. Credits are left out and cannot be ticked; rows that look like
 * something already typed are left out but can be ticked back in.
 */

export function ImportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} labelledBy="import-title" variant="tall">
      {/* Mounted only while open, so a closed import forgets the file. */}
      <ImportFlow onClose={onClose} />
    </Sheet>
  )
}

type Review = { file: string; rows: StatementRow[]; unread: number }

const textLink =
  "min-h-target text-body underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"

/** "14 Nov" — the day and month without the weekday. */
const dayAndMonth = (date: string) => `${Number(date.slice(8))} ${monthShort(date)}`

function ImportFlow({ onClose }: { onClose: () => void }) {
  const { data, actions } = useStore()
  const toast = useUndoToast()
  const [review, setReview] = useState<Review | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  function load(file: string, rows: StatementRow[], unread = 0) {
    setReview({ file, rows: flagRows(rows, data.personal), unread })
    setError(null)
  }

  async function onFile(picked: File) {
    const lower = picked.name.toLowerCase()
    if (lower.endsWith(".csv")) {
      const parsed = parseCsv(await picked.text())
      if (parsed.rows.length === 0) {
        setError(`Argali could not read any rows in “${picked.name}”. Export the statement as CSV again.`)
        return
      }
      load(picked.name, parsed.rows, parsed.unread)
      return
    }
    if (lower.endsWith(".pdf")) {
      // TODO(decision #13): PDF text extraction is server work.
      setError("PDF statements cannot be read yet. Export the statement as CSV from your bank and choose that file.")
      return
    }
    setError(
      `“${picked.name}” is not a CSV or PDF. Export the statement as CSV or PDF from your bank and choose that file.`
    )
  }

  return (
    <div className="flex min-h-full flex-1 flex-col gap-ar-4 px-ar-4 pt-ar-4">
      <header className="flex flex-col gap-ar-3">
        <div className="flex items-center justify-between gap-ar-3">
          {review ? (
            <IconButton label="Back to choosing a file" onClick={() => setReview(null)}>
              <BackIcon />
            </IconButton>
          ) : (
            <span />
          )}
          <IconButton label="Close" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>
        <h2 id="import-title" className="font-display text-empty-heading font-extrabold uppercase">
          {review ? "Check before importing" : "Import expenses"}
        </h2>
      </header>

      {review ? (
        <ReviewList
          review={review}
          typed={data.personal}
          onRows={(rows) => setReview({ ...review, rows })}
          onAnother={() => setReview(null)}
          onConfirm={() => {
            const { summary, undo } = actions.importRows(review.rows, review.file)
            onClose()
            toast(
              `Imported ${summary.count} ${summary.count === 1 ? "expense" : "expenses"}. See them in Activity.`,
              undo,
              "Import undone"
            )
          }}
        />
      ) : (
        <div className="flex flex-col gap-ar-4 pb-ar-6">
          <div className="flex flex-col items-center gap-ar-3 rounded-card border-2 border-dashed border-edge px-ar-4 py-ar-6 text-center">
            <ImportIcon size={36} />
            <h3 className="text-heading text-ink">Choose a CSV or PDF statement</h3>
            <p className="max-w-[34ch] text-body text-ink-muted">
              Download it from your bank&rsquo;s app or internet banking, then pick it here.
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.pdf,text/csv,application/pdf"
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
              onChange={(e) => {
                const picked = e.target.files?.[0]
                e.target.value = ""
                if (picked) void onFile(picked)
              }}
            />
            <Button data-autofocus onClick={() => inputRef.current?.click()}>
              Choose file
            </Button>
            {/* Demo only: the sample is not offered in a production build. */}
            {import.meta.env.DEV && (
              <button
                type="button"
                className={cn(textLink, "text-ink-muted")}
                onClick={() => load("statement-november.csv", STATEMENT)}
              >
                Try with a sample statement
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="text-body text-over-text">
              {error}
            </p>
          )}

          <ul className="flex flex-col gap-ar-3 text-body text-ink">
            {[
              "Argali never logs in to your bank. You pick the file.",
              "Nothing is saved until you have checked the list.",
              "Expenses you already typed are spotted and left out.",
            ].map((line) => (
              <li key={line} className="flex gap-ar-3">
                <CheckIcon size={18} className="mt-[3px] flex-none text-accent" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function ReviewList({
  review,
  typed,
  onRows,
  onAnother,
  onConfirm,
}: {
  review: Review
  typed: Expense[]
  onRows: (rows: StatementRow[]) => void
  onAnother: () => void
  onConfirm: () => void
}) {
  const { data } = useStore()
  const { rows, file, unread } = review
  const effect = importEffect(data.personal, data.limitHistory, data.today, rows)
  // Rounded the way Home rounds it: money left goes down, money over goes up.
  const today = heroNumber(effect.leftTodayAfter)

  const tickable = rows.filter((r) => !r.credit)
  const allOn = tickable.length > 0 && tickable.every((r) => r.on)

  const dates = rows.map((r) => r.date).sort()
  const first = dates[0]
  const last = dates[dates.length - 1]
  const sameMonth = first.slice(0, 7) === last.slice(0, 7)
  const range =
    first === last
      ? dayAndMonth(first)
      : `${sameMonth ? Number(first.slice(8)) : dayAndMonth(first)} to ${dayAndMonth(last)}`

  return (
    <>
      <div className="flex flex-col gap-ar-1">
        <p className="text-body text-ink-muted">
          {file}: {rows.length} {rows.length === 1 ? "row" : "rows"}, {range}
        </p>
        {unread > 0 && (
          <p className="text-body text-over-text">
            {unread} {unread === 1 ? "line" : "lines"} could not be read and {unread === 1 ? "is" : "are"} not listed.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-ar-4">
          <button
            type="button"
            className={cn(textLink, "text-accent")}
            onClick={() => onRows(rows.map((r) => (r.credit ? r : { ...r, on: !allOn })))}
          >
            {allOn ? "Untick all" : "Tick all"}
          </button>
          <button type="button" className={cn(textLink, "text-ink-muted")} onClick={onAnother}>
            Choose another file
          </button>
        </div>
      </div>

      <ul className="flex flex-col">
        {rows.map((row) => (
          <ImportRow
            key={row.id}
            row={row}
            match={row.flag === "dup" ? duplicateOf(row, typed) : undefined}
            onChange={(next) => onRows(rows.map((r) => (r.id === row.id ? next : r)))}
          />
        ))}
      </ul>

      <div className="sticky bottom-0 -mx-ar-4 mt-auto flex flex-col gap-ar-3 border-t border-line bg-card px-ar-4 pt-ar-3 pb-ar-4">
        {effect.count > 0 && (
          <p aria-live="polite" className="text-body-strong text-ink">
            After this import:{" "}
            {`${formatLeiWhole(lei(today.whole))} lei ${today.over ? "over" : "left"} today`}, ghost balance {formatLeiWhole(effect.ghostLostAfter)}
            {effect.ghostDelta > 0 ? ` (${formatLeiWhole(effect.ghostDelta)} more).` : " (no change)."}
          </p>
        )}
        {effect.count > 0 ? (
          <Button full onClick={onConfirm}>
            Import {effect.count} {effect.count === 1 ? "expense" : "expenses"}, {formatLei(effect.total)} lei
          </Button>
        ) : (
          <Button full inactive>
            Tick at least one row
          </Button>
        )}
      </div>
    </>
  )
}

function ImportRow({
  row,
  match,
  onChange,
}: {
  row: StatementRow
  /** The typed expense this row appears to repeat. */
  match: Expense | undefined
  onChange: (next: StatementRow) => void
}) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const flagId = `${row.id}-flag`

  let flagText: string | null = null
  if (row.flag === "in") {
    flagText = "Money in, not an expense. Left out."
  } else if (match) {
    const when = `${weekdayShort(match.date)} ${Number(match.date.slice(8))}`
    const what = `Looks like “${match.name}, ${formatLei(match.amount)}” you typed on ${when}.`
    flagText = row.on ? `${what} Ticked, so it will be counted twice.` : `${what} Left out.`
  }

  return (
    <li className="flex items-start gap-ar-1 border-b border-line py-ar-2 last:border-b-0">
      <label className="grid size-target flex-none place-items-center">
        <Checkbox
          checked={row.on}
          disabled={row.credit}
          onChange={(on) => onChange({ ...row, on })}
          label={`${row.on ? "Included" : "Left out"}: ${row.name}, ${formatLei(row.amount)} lei, ${shortDate(row.date)}`}
          describedBy={flagText ? flagId : undefined}
        />
      </label>
      <div className="min-w-0 flex-1 pt-ar-2">
        <div className="flex items-start justify-between gap-ar-3">
          <div className="min-w-0">
            <p className={cn("text-body-strong", row.on ? "text-ink" : "text-ink-muted")}>{row.name}</p>
            <p className="truncate text-caption text-ink-muted">
              {shortDate(row.date)}, {row.raw}
            </p>
          </div>
          <p
            className={cn(
              "flex-none font-display text-amount-row tabular-nums",
              row.credit ? "text-accent" : row.on ? "text-ink" : "text-ink-muted"
            )}
          >
            {row.credit ? "+" : "−"}
            {formatLei(row.amount)}
          </p>
        </div>

        {flagText && (
          <p id={flagId} className="mt-ar-1 text-caption text-ink-muted">
            {flagText}
          </p>
        )}

        {!row.credit && (
          <div className="mt-ar-1 flex flex-col items-end gap-ar-2">
            <button
              type="button"
              aria-expanded={pickerOpen}
              aria-label={`${CATEGORY_LABEL[row.category]}. Change the category for ${row.name}.`}
              onClick={() => setPickerOpen((v) => !v)}
              className="flex min-h-target items-center gap-ar-2 rounded-control border-[1.5px] border-edge px-ar-3 text-note text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {CATEGORY_LABEL[row.category]}
              <ChevronDownIcon size={16} />
            </button>
            {pickerOpen && (
              <div role="group" aria-label={`Category for ${row.name}`} className="flex flex-wrap justify-end gap-ar-2">
                {CATEGORY_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={row.category === key}
                    onClick={() => {
                      onChange({ ...row, category: key })
                      setPickerOpen(false)
                    }}
                    className={cn(
                      "min-h-target rounded-pill border-[1.5px] px-ar-3 text-note focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink",
                      row.category === key ? "border-ink bg-ink font-bold text-page" : "border-edge text-ink"
                    )}
                  >
                    {CATEGORY_LABEL[key]}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  )
}
