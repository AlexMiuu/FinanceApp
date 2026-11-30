import { daySpent, limitOn, ownShare, type Expense, type LimitStep } from "../domain/budget"
import type { CategoryKey } from "../domain/categories"
import type { ISODate } from "../domain/calendar"
import { parseAmount } from "../domain/money"

/** What Activity can narrow and order its list by. One Filter button holds all of it. */
export interface Filters {
  categories: CategoryKey[]
  source: "all" | "typed" | "statement"
  overOnly: boolean
  sort: "newest" | "largest"
}

export const emptyFilters: Filters = { categories: [], source: "all", overOnly: false, sort: "newest" }

export function activeFilterCount(f: Filters): number {
  return (
    (f.categories.length > 0 ? 1 : 0) +
    (f.source === "all" ? 0 : 1) +
    (f.overOnly ? 1 : 0) +
    (f.sort === "newest" ? 0 : 1)
  )
}

/** The expenses a search and a set of filters leave. `all` is needed to judge whether a day went over. */
export function filterExpenses(all: Expense[], history: LimitStep[], query: string, f: Filters): Expense[] {
  const q = query.trim().toLowerCase()
  const amount = /^[\d\s.,]+$/.test(q) ? parseAmount(q.replace(/\s/g, "")) : 0
  return all.filter((e) => {
    if (q && !e.name.toLowerCase().includes(q) && !(amount > 0 && e.amount === amount)) return false
    if (f.categories.length > 0 && !f.categories.includes(e.category)) return false
    if (f.source === "typed" && e.source === "statement") return false
    if (f.source === "statement" && e.source !== "statement") return false
    if (f.overOnly && daySpent(all, e.date) <= limitOn(history, e.date)) return false
    return true
  })
}

export interface DayGroup {
  /** Null for "largest first", which is one flat list. */
  date: ISODate | null
  items: Expense[]
  total: number
}

const totalOf = (items: Expense[]) => items.reduce((t, e) => t + ownShare(e), 0)

/** Newest day first, and the newest entry first within a day. */
export function groupExpenses(items: Expense[], sort: Filters["sort"]): DayGroup[] {
  if (items.length === 0) return []
  if (sort === "largest") {
    const ordered = [...items].sort((a, b) => ownShare(b) - ownShare(a))
    return [{ date: null, items: ordered, total: totalOf(ordered) }]
  }
  const byDate = new Map<ISODate, Expense[]>()
  for (const e of items) {
    const list = byDate.get(e.date)
    if (list) list.unshift(e)
    else byDate.set(e.date, [e])
  }
  return [...byDate.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, list]) => ({ date, items: list, total: totalOf(list) }))
}
