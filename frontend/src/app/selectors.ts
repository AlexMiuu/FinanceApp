import { useMemo } from "react"
import {
  accountBalance,
  availableToPutAside,
  daySpent,
  eachDay,
  ghost,
  ghostBalance,
  heroNumber,
  leftToday,
  limitOn,
  monthLimit,
  monthStart,
  ownShare,
  projectMonth,
  settlement,
  sharedWeekView,
  weekView,
} from "@/domain"
import type { Bani, CategoryKey, Expense } from "@/domain"
import { useStore, type AppData } from "./store"

/**
 * Every number on every screen, computed here from `src/domain` and nowhere else.
 *
 * The hard rule in the handoff is that components never work out left-today, the
 * week pot, the ghost balance, a settlement or a projection themselves. This file
 * is the one place allowed to call the domain, so there is exactly one answer to
 * each question and the tests cover it.
 */

export interface Derived {
  today: string
  /** The limit that applies today. Past days keep their own. */
  limitToday: Bani
  spentToday: Bani
  leftToday: Bani
  hero: { whole: number; over: boolean }
  week: ReturnType<typeof weekView>
  ghost: ReturnType<typeof ghost>
  ghostBalance: Bani
  account: Bani
  settlement: ReturnType<typeof settlement>
  monthSpent: Bani
  monthLimit: Bani
  onPaceFor: Bani
  /** Positive: under the limit so far. Negative: over it. */
  savedSoFar: Bani
  /** Running total of spend for each day of the month so far. */
  cumulative: Array<{ date: string; spent: Bani; running: Bani; limitRunning: Bani }>
  byCategory: Array<{
    key: CategoryKey
    spent: Bani
    limit: Bani
    /** limit minus spent; negative when over. Meaningless when there is no limit. */
    remaining: Bani
    over: boolean
    share: number
  }>
  /** Kept under the limit this month, less what has already gone into a target. */
  availableToPutAside: Bani
  /** Both people against twice the limit. Null unless sharing is active. */
  shared: { week: ReturnType<typeof sharedWeekView>; hero: { whole: number; over: boolean } } | null
  /** The running totals of this week only, for Insights' "This week". */
  weekCumulative: Array<{ date: string; spent: Bani; running: Bani; limitRunning: Bani }>
  /** Month limit minus the projection. Negative: on pace to go over. */
  paceUnder: Bani
  /** Days of this month so far that stayed at or under their limit, and how many there were. */
  monthDaysUnder: number
  monthDaysElapsed: number
  /** Spent so far divided by the days so far — what Goals calls "averaged N lei a day". */
  averagePerDay: Bani
}

export function monthExpenses(data: AppData): Expense[] {
  const first = monthStart(data.today)
  return data.personal.filter((e) => e.date >= first && e.date <= data.today)
}

export function useDerived(): Derived {
  const { data } = useStore()

  return useMemo(() => {
    const { personal, limitHistory, today } = data

    const month = monthExpenses(data)
    const monthSpent = month.reduce((t, e) => t + ownShare(e), 0)
    const g = ghost(personal, limitHistory, today)

    const since = new Set(data.sinceAnchorExpenseIds)
    const incomeSince = new Set(data.sinceAnchorIncomeIds)
    const account = accountBalance(
      data.accountAnchor,
      personal.filter((e) => since.has(e.id)),
      data.income.filter((i) => incomeSince.has(i.id))
    )

    const days = eachDay(monthStart(today), today)
    let running = 0
    let limitRunning = 0
    const cumulative = days.map((date) => {
      const spent = daySpent(personal, date)
      running += spent
      limitRunning += limitOn(limitHistory, date)
      return { date, spent, running, limitRunning }
    })

    const limitsSoFar = cumulative.length ? cumulative[cumulative.length - 1].limitRunning : 0
    const monthDaysUnder = cumulative.filter((p) => p.spent <= limitOn(limitHistory, p.date)).length

    const byCategory = (Object.keys(data.categoryLimits) as CategoryKey[])
      .map((key) => {
        const spent = month.filter((e) => e.category === key).reduce((t, e) => t + ownShare(e), 0)
        const limit = data.categoryLimits[key]
        return {
          key,
          spent,
          limit,
          remaining: limit - spent,
          over: limit > 0 && spent > limit,
          share: monthSpent > 0 ? spent / monthSpent : 0,
        }
      })
      .sort((a, b) => b.spent - a.spent)

    const left = leftToday(personal, limitHistory, today)
    const week = weekView(personal, limitHistory, today)

    let shared: Derived["shared"] = null
    if (data.sharing === "active") {
      const both = sharedWeekView(personal, limitHistory, today, data.partnerDaily)
      const bothToday = both.days.find((day) => day.state === "today")!
      shared = { week: both, hero: heroNumber(bothToday.left) }
    }

    let weekRunning = 0
    let weekLimitRunning = 0
    const weekCumulative = week.days
      .filter((day) => day.state !== "future")
      .map((day) => {
        weekRunning += day.spent
        weekLimitRunning += day.limit
        return { date: day.date, spent: day.spent, running: weekRunning, limitRunning: weekLimitRunning }
      })
    const monthLimitTotal = monthLimit(limitHistory, today)
    const onPaceFor = projectMonth(monthSpent, today)

    return {
      today,
      limitToday: limitOn(limitHistory, today),
      spentToday: daySpent(personal, today),
      leftToday: left,
      hero: heroNumber(left),
      week,
      shared,
      weekCumulative,
      paceUnder: monthLimitTotal - onPaceFor,
      ghost: g,
      ghostBalance: ghostBalance(account, g),
      account,
      settlement: settlement(data.shared),
      monthSpent,
      monthLimit: monthLimitTotal,
      onPaceFor,
      savedSoFar: limitsSoFar - monthSpent,
      cumulative,
      byCategory,
      availableToPutAside: availableToPutAside(g.kept, data.putAside),
      monthDaysUnder,
      monthDaysElapsed: cumulative.length,
      averagePerDay: cumulative.length ? Math.round(monthSpent / cumulative.length) : 0,
    }
  }, [data])
}
