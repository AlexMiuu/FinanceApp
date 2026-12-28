import { useState } from "react"
import { CATEGORY_LABEL, daySpent, formatLei, formatLeiWhole, limitOn, monthStart, ownShare, type Expense } from "@/domain"
import { cn } from "@/lib/utils"
import { useStore } from "@/app/store"
import { useDerived, monthExpenses } from "@/app/selectors"
import { activeFilterCount, emptyFilters, filterExpenses, groupExpenses, type Filters } from "@/app/activityFilters"
import { useUndoToast } from "@/ui/Toast"
import { Button, IconButton } from "@/ui/Button"
import { Amount } from "@/ui/Card"
import { ChevronDownIcon, CloseIcon, FilterIcon, ImportIcon, SearchIcon } from "@/ui/icons"
import { dayGroupLabel, monthName, shortDate } from "@/app/dates"
import { FilterSheet } from "./FilterSheet"

/**
 * Activity: every expense, newest first, grouped by day.
 *
 * Deleting is immediate and ends in a toast with Undo, like everything else that
 * touches money. Rows carry no divider lines — spacing separates them — and the
 * day header carries the day's total, so "what happened on Wednesday" needs no
 * arithmetic from the reader.
 */
export function ActivityScreen({
  onEdit,
  onImport,
  initialFilters = emptyFilters,
}: {
  onEdit: (expense: Expense) => void
  onImport: () => void
  /** Set when arriving from a category on Insights. */
  initialFilters?: Filters
}) {
  const { data, actions } = useStore()
  const d = useDerived()
  const toast = useUndoToast()

  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<Filters>(initialFilters)
  const [filterOpen, setFilterOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  const first = monthStart(d.today)
  const monthIncome = data.income
    .filter((i) => i.date >= first && i.date <= d.today)
    .reduce((t, i) => t + i.amount, 0)
  const monthCount = monthExpenses(data).length

  const matching = filterExpenses(data.personal, data.limitHistory, query, filters)
  const groups = groupExpenses(matching, filters.sort)
  const filterCount = activeFilterCount(filters)
  const filtering = filterCount > 0 || query.trim().length > 0

  const renderRow = (e: Expense) => (
    <Row
      key={e.id}
      expense={e}
      repeats={data.repeating.includes(e.id)}
      showDate={filters.sort === "largest"}
      open={expanded === e.id}
      onToggle={() => setExpanded(expanded === e.id ? null : e.id)}
      onEdit={() => onEdit(e)}
      onAgain={() => {
        const { undo } = actions.addExpense({ date: d.today, name: e.name, category: e.category, amount: e.amount })
        toast(`Added ${formatLei(e.amount)} lei · ${CATEGORY_LABEL[e.category]}`, undo, `Removed ${e.name}`)
      }}
      onDelete={() => {
        const undo = actions.deleteExpense(e.id)
        setExpanded(null)
        toast(`Removed ${e.name}`, undo, `Restored ${e.name}`)
      }}
    />
  )

  return (
    <div className="flex flex-col gap-ar-4 px-ar-4 desktop:px-0">
      <section aria-labelledby="spent-title">
        <h2 id="spent-title" className="text-heading text-ink">
          Spent in {monthName(d.today)}
        </h2>
        <Amount value={d.monthSpent} size="page" className="mt-ar-1" />
        <p className="mt-ar-1 text-note text-ink-muted">
          {monthCount} {monthCount === 1 ? "expense" : "expenses"}
        </p>
        {monthIncome > 0 && (
          <p className="mt-ar-1 text-note font-bold text-accent">
            +{formatLeiWhole(monthIncome)} lei income in {monthName(d.today)}
          </p>
        )}
        <Button variant="secondary" className="mt-ar-3" onClick={onImport}>
          <ImportIcon size={20} />
          Import expenses
        </Button>
      </section>

      {data.lastImport && (
        <div className="flex items-start gap-ar-2 rounded-card bg-card p-ar-4">
          <div className="min-w-0 flex-1">
            <p className="text-body text-ink">
              {data.lastImport.count} expenses from {data.lastImport.file} added, {formatLei(data.lastImport.total)} lei
              in all.
            </p>
            <div className="mt-ar-2 flex flex-wrap gap-ar-2">
              <Button variant="secondary" onClick={() => setFilters({ ...emptyFilters, source: "statement" })}>
                Show them
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  actions.undoLastImport()
                  toast("Import undone")
                }}
              >
                Undo
              </Button>
            </div>
          </div>
          <IconButton label="Dismiss" onClick={actions.dismissImportBanner}>
            <CloseIcon size={20} />
          </IconButton>
        </div>
      )}

      <div className="flex items-stretch gap-ar-3">
        <div className="flex min-h-field min-w-0 flex-1 items-center gap-ar-2 rounded-control border-[1.5px] border-edge px-ar-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
          <SearchIcon size={20} className="flex-none text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or amount"
            aria-label="Search name or amount"
            className="w-full min-w-0 bg-transparent text-body text-ink outline-none placeholder:text-ink-muted"
          />
        </div>
        <button
          type="button"
          aria-label={filterCount > 0 ? `Filter, ${filterCount} on` : "Filter"}
          onClick={() => setFilterOpen(true)}
          className="flex min-h-field flex-none items-center gap-ar-2 rounded-control border-[1.5px] border-edge px-ar-4 text-body-strong text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <FilterIcon size={20} />
          Filter
          {filterCount > 0 && (
            <span
              aria-hidden="true"
              className="grid min-w-[24px] place-items-center rounded-pill bg-ink px-[6px] text-caption font-bold text-page"
            >
              {filterCount}
            </span>
          )}
        </button>
      </div>

      {groups.length === 0 ? (
        <p className="py-ar-7 text-center text-body text-ink-muted">
          No expenses match. Clear the search or pick another filter.
        </p>
      ) : (
        <div className="flex flex-col gap-ar-5">
          {groups.map((group) => {
            if (group.date === null) {
              return (
                <ul key="largest" aria-label="Largest first" className="flex flex-col gap-ar-1">
                  {group.items.map(renderRow)}
                </ul>
              )
            }
            const wholeDay = daySpent(data.personal, group.date)
            const over = wholeDay > limitOn(data.limitHistory, group.date)
            return (
              <section key={group.date} aria-labelledby={`day-${group.date}`}>
                <h3 id={`day-${group.date}`} className="flex items-baseline justify-between gap-ar-3 py-ar-2">
                  <span className="text-body-strong font-bold text-ink">{dayGroupLabel(group.date, d.today)}</span>
                  <span className="text-right text-note font-normal text-ink-muted tabular-nums">
                    {filtering && group.total !== wholeDay
                      ? `${formatLei(group.total)} of ${formatLei(wholeDay)} lei`
                      : `${formatLei(wholeDay)} lei`}
                    {over && <span className="font-semibold text-over-text">, over the limit</span>}
                  </span>
                </h3>
                <ul className="flex flex-col gap-ar-1">{group.items.map(renderRow)}</ul>
              </section>
            )
          })}
        </div>
      )}

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        onApply={setFilters}
        countFor={(draft) => filterExpenses(data.personal, data.limitHistory, query, draft).length}
      />
    </div>
  )
}

function Row({
  expense: e,
  repeats,
  open,
  showDate,
  onToggle,
  onEdit,
  onAgain,
  onDelete,
}: {
  expense: Expense
  repeats: boolean
  open: boolean
  showDate: boolean
  onToggle: () => void
  onEdit: () => void
  onAgain: () => void
  onDelete: () => void
}) {
  // TODO(decision #15): the design shows a time ("Food, 13:30"), but entries are
  // keyed on the date alone until the API returns `occurredAt`. None is invented.
  const detail = [
    CATEGORY_LABEL[e.category],
    showDate ? shortDate(e.date) : null,
    e.shared ? `your half of ${formatLei(e.amount)}` : null,
    e.source === "statement" ? "from statement" : null,
    repeats ? "repeats monthly" : null,
  ]
    .filter(Boolean)
    .join(", ")

  return (
    <li className={cn("rounded-control", open && "bg-card")}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={cn(
          "flex min-h-row w-full items-center gap-ar-3 rounded-control py-ar-2 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink",
          open && "px-ar-3"
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body-strong text-ink">{e.name}</span>
          <span className="block text-note text-ink-muted">{detail}</span>
        </span>
        <span className="flex-none font-display text-amount-row text-ink tabular-nums">−{formatLei(ownShare(e))}</span>
        <ChevronDownIcon size={20} className={cn("flex-none text-ink-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="flex flex-wrap gap-ar-2 px-ar-3 pb-ar-3">
          <Button variant="secondary" onClick={onEdit}>
            Edit
          </Button>
          <Button variant="secondary" onClick={onAgain}>
            Again
          </Button>
          <Button variant="secondary" onClick={onDelete}>
            Delete
          </Button>
        </div>
      )}
    </li>
  )
}
