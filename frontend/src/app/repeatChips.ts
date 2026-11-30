import { addDays } from "../domain/calendar"
import type { Expense } from "../domain/budget"
import type { CategoryKey } from "../domain/categories"
import type { ISODate } from "../domain/calendar"
import type { Bani } from "../domain/money"

export interface RepeatChip {
  name: string
  amount: Bani
  category: CategoryKey
}

/**
 * The three "Again" chips.
 *
 * TODO(decision #10): the prototype hard-codes Lunch 38, Coffee 14, Bolt 18. The
 * rule here is the one the open question proposes — the three most frequent
 * entries of the last 30 days, each at its most common amount — with ties going
 * to whichever was used most recently. On the sample month it produces exactly
 * those three. Fewer than three repeated names means no row.
 */
export function repeatChips(expenses: Expense[], today: ISODate): RepeatChip[] {
  const from = addDays(today, -30)
  const byName = new Map<string, Expense[]>()
  for (const e of expenses) {
    if (e.date < from || e.date > today) continue
    const list = byName.get(e.name)
    if (list) list.push(e)
    else byName.set(e.name, [e])
  }

  const lastDate = (list: Expense[]) => list.reduce((latest, e) => (e.date > latest ? e.date : latest), list[0].date)

  const ranked = [...byName.values()]
    .filter((list) => list.length > 1)
    .sort((a, b) => b.length - a.length || lastDate(b).localeCompare(lastDate(a)))
    .slice(0, 3)

  if (ranked.length < 3) return []

  return ranked.map((list) => {
    const counts = new Map<Bani, number>()
    for (const e of list) counts.set(e.amount, (counts.get(e.amount) ?? 0) + 1)
    const [amount] = [...counts].sort((a, b) => b[1] - a[1])[0]
    return { name: list[0].name, amount, category: list[list.length - 1].category }
  })
}
