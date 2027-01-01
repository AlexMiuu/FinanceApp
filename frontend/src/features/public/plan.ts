/**
 * The visitor's plan and the figures the public pages show from it.
 *
 * Tax and the split come from the domain module (salary.ts, onboarding.ts); this
 * file only picks which of its answers a screen needs, so components do no sums.
 * Pure, DOM-free and tested in __tests__/plan.test.ts.
 */
import {
  EMPTY_SPLIT,
  JOB_KEYS,
  lei,
  salaryFromGross,
  salaryFromNet,
  splitStatus,
  squareUnit,
  SETUP_LIMIT_MAX,
  SETUP_LIMIT_MIN,
  type Bani,
  type ISODate,
  type CategoryKey,
  type JobKey,
  type SalaryBreakdown,
  type Split,
} from "@/domain"
import type { FirstDay } from "@/app/firstDay"

export type SalaryMode = "gross" | "net"
export type GoalKey = "holiday" | "cushion" | "coat" | "own"
export type RuleIndex = 0 | 1 | 2 | 3
/** How far through sign-up a new account is. null: not signing up. */
export type Stage = "verify" | "setup" | null

export interface Plan {
  mode: SalaryMode
  /** The salary field as typed: digits only, at most 6. */
  value: string
  split: Split
  goal: GoalKey
  goalName: string
  /** The own goal's price field as typed: digits only. */
  goalPrice: string
  /** OPEN-QUESTIONS P4: a goal is saved only if the visitor picked or edited one. */
  goalChosen: boolean
  rule: RuleIndex
  stage: Stage
}

export const DEFAULT_PLAN: Plan = {
  mode: "gross",
  value: "8000",
  split: EMPTY_SPLIT,
  goal: "holiday",
  goalName: "",
  goalPrice: "5000",
  goalChosen: false,
  rule: 0,
  stage: null,
}

export const GOAL_NAME_MAX = 30

/** Digits only, at most `max`: every number field on these pages. */
export const digits = (raw: string, max = 6): string => raw.replace(/\D/g, "").slice(0, max)

/** A digits-only field read as whole lei. */
export const typedLei = (raw: string): Bani => lei(Number(raw) || 0)

export function salaryOf(plan: Pick<Plan, "mode" | "value">): SalaryBreakdown {
  const typed = typedLei(plan.value)
  return plan.mode === "gross" ? salaryFromGross(typed) : salaryFromNet(typed)
}

/** Take-home: worked out from the gross, or exactly what was typed. */
export function netOf(plan: Pick<Plan, "mode" | "value">): Bani {
  return plan.mode === "gross" ? salaryOf(plan).net : typedLei(plan.value)
}

/** Switching mode converts the figure: 8 000 gross becomes 4 680 take-home and back. */
export function switchMode(plan: Plan, mode: SalaryMode): Plan {
  if (plan.mode === mode) return plan
  const s = salaryOf(plan)
  const next = mode === "gross" ? s.gross : netOf(plan)
  return { ...plan, mode, value: next > 0 ? String(Math.round(next / 100)) : "" }
}

export const taxOf = (s: SalaryBreakdown): Bani => s.gross - s.net

/** What a number field shows for an amount: whole lei, no grouping. */
export const fieldValue = (b: Bani): string => String(Math.round(b / 100))

/** The square note adds "The last one is smaller." when net is not a whole number of squares. */
export const lastSquareSmaller = (net: Bani): boolean => net > 0 && net % squareUnit(net) !== 0

/** Today in the visitor's own time zone, as the domain's ISO date. */
export function localToday(now = new Date()): ISODate {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** A CSS width for part of a whole, clamped to 0–100%. */
export function widthOf(part: Bani, whole: Bani): string {
  if (whole <= 0) return "0%"
  return `${Math.max(0, Math.min(100, (part / whole) * 100)).toFixed(1)}%`
}

/** The sign-up plan bar: each job in order, then what is left, as shares of the larger of net and used. */
export function allocationParts(net: Bani, split: Split): Array<{ key: JobKey | "rest"; width: string }> {
  const { used, left } = splitStatus(net, split)
  const whole = Math.max(net, used, 1)
  const parts: Array<{ key: JobKey | "rest"; width: string }> = JOB_KEYS.filter((k) => split[k] > 0).map((k) => ({
    key: k,
    width: widthOf(split[k], whole),
  }))
  if (left > 0) parts.push({ key: "rest", width: widthOf(left, whole) })
  return parts
}

/** Which of the split block's four lines applies. */
export function splitLine(net: Bani, split: Split): "none" | "some" | "all" | "over" {
  const { used, left } = splitStatus(net, split)
  if (left < 0) return "over"
  if (left === 0 && net > 0) return "all"
  return used === 0 ? "none" : "some"
}

export const GOALS: Array<{ key: GoalKey; price: Bani }> = [
  { key: "holiday", price: lei(3000) },
  { key: "cushion", price: lei(10000) },
  { key: "coat", price: lei(1200) },
  { key: "own", price: 0 },
]

export function goalPriceOf(plan: Plan): Bani {
  return plan.goal === "own" ? typedLei(plan.goalPrice) : (GOALS.find((g) => g.key === plan.goal)?.price ?? 0)
}

/**
 * The decorative climb under a goal: one bar per month (at most 24), each a little
 * taller, with every third a step down so it reads as saving rather than a ramp.
 * Twelve outlines when there is no date yet. Percent heights.
 */
export function climbHeights(months: number | null): number[] {
  const steps = months ? Math.min(24, months) : 12
  return Array.from({ length: steps }, (_, i) => Math.round(18 + (82 * (i + 1)) / steps - (i % 3 === 1 ? 7 : 0)))
}

/* ── The one-week challenge demo. Nothing in it is saved. ── */

export const CHALLENGE_CAP = lei(150)
const CAP_START = lei(90)
const CAP_STEP = lei(40)
/** The cap demo takes three dinners at most. */
export const CAP_TRIES_MAX = 3

export const isCapRule = (rule: RuleIndex): boolean => rule === 3

export function capSpent(tries: number): Bani {
  return CAP_START + CAP_STEP * Math.min(CAP_TRIES_MAX, tries)
}

/** The weekly cap demo: how far along, and by how much under or over 150 lei. */
export function capStatus(tries: number): { spent: Bani; over: boolean; amount: Bani; width: string } {
  const spent = capSpent(tries)
  const over = spent > CHALLENGE_CAP
  return { spent, over, amount: Math.abs(CHALLENGE_CAP - spent), width: widthOf(spent, CHALLENGE_CAP) }
}

/** Monday to Saturday kept, Sunday not yet; a logged try breaks Saturday. */
export function weekDays(broken: boolean): Array<"ok" | "bad" | "off"> {
  return Array.from({ length: 7 }, (_, i) => (i === 6 ? "off" : i === 5 && broken ? "bad" : "ok"))
}

/* ── First day ── */

/** Food → food, Transport → transport, Rent and bills → home, Fun → fun. 0 means no limit. */
export function categoryLimitsFrom(split: Split): Record<CategoryKey, Bani> {
  return { food: split.food, transport: split.transport, home: split.home, fun: split.fun, health: 0, other: 0 }
}

/** −10 / +10 on the first-day limit, kept between 10 and 2 000 lei (OPEN-QUESTIONS P7). */
export function stepLimit(limit: Bani, direction: 1 | -1): Bani {
  return Math.min(SETUP_LIMIT_MAX, Math.max(SETUP_LIMIT_MIN, limit + direction * lei(10)))
}

/** A typed limit: whole lei, no higher than 2 000. Under 10 is left for the form to flag. */
export const typedLimit = (raw: string): Bani => Math.min(SETUP_LIMIT_MAX, typedLei(raw))

/** Which sentence explains the suggested limit. */
export function limitReason(net: Bani, split: Split): "plan" | "noSplit" | "noSalary" {
  if (net <= 0) return "noSalary"
  return split.home === 0 && split.savings === 0 ? "noSplit" : "plan"
}

export function firstDayFrom(plan: Plan, limit: Bani, bank: Bani, goalFallbackName: string, goalName: string): FirstDay {
  const price = goalPriceOf(plan)
  return {
    limit,
    bank,
    categoryLimits: categoryLimitsFrom(plan.split),
    goal:
      plan.goalChosen && price > 0
        ? { name: plan.goal === "own" ? plan.goalName.trim() || goalFallbackName : goalName, total: price }
        : null,
  }
}
