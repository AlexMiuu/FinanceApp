import type { Bani, CategoryKey } from "@/domain"

/**
 * What finishing first-day setup saves (handoff-public PUBLIC-PAGES §8): the daily
 * limit, effective today (the only time a limit is immediate), the account anchor,
 * monthly category limits from the landing-page split, and the goal if the visitor
 * chose one. The salary and the Savings figure are not kept.
 *
 * TODO(step 4): one server call, accepted once per account (API-NEEDS "Save first
 * day"). Until the store is real it is applied to the in-memory store instead.
 */
export interface FirstDay {
  limit: Bani
  bank: Bani
  categoryLimits: Record<CategoryKey, Bani>
  goal: { name: string; total: Bani } | null
}
