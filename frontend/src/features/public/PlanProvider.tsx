import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react"
import { EMPTY_SPLIT, JOB_KEYS, type Split } from "@/domain"
import { STORAGE_REGISTRY, readStored, removeStored, writeStored } from "@/lib/storage"
import { DEFAULT_PLAN, digits, type Plan } from "./plan"

/**
 * The plan travels with the visitor from landing to sign up, code and setup
 * (PUBLIC-PAGES §1). It sits in session storage so a reload or the Google redirect
 * keeps it; it is cleared once setup saves it, or when an existing account signs in.
 */

type PlanState = {
  plan: Plan
  update: (change: (prev: Plan) => Plan) => void
  clear: () => void
}

const PlanContext = createContext<PlanState | null>(null)

/** Session storage can hold anything a hand edit left there; keep only what fits. */
function readPlan(): Plan {
  const raw = readStored<Partial<Plan> | null>(STORAGE_REGISTRY.publicPlan, null)
  if (!raw || typeof raw !== "object") return DEFAULT_PLAN
  const split: Split = { ...EMPTY_SPLIT }
  for (const k of JOB_KEYS) {
    const v = raw.split?.[k]
    if (typeof v === "number" && Number.isInteger(v) && v >= 0) split[k] = v
  }
  const pick = <T,>(value: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(value as T) ? (value as T) : fallback
  return {
    mode: pick(raw.mode, ["gross", "net"] as const, DEFAULT_PLAN.mode),
    value: typeof raw.value === "string" ? digits(raw.value) : DEFAULT_PLAN.value,
    split,
    goal: pick(raw.goal, ["holiday", "cushion", "coat", "own"] as const, DEFAULT_PLAN.goal),
    goalName: typeof raw.goalName === "string" ? raw.goalName.slice(0, 30) : "",
    goalPrice: typeof raw.goalPrice === "string" ? digits(raw.goalPrice) : DEFAULT_PLAN.goalPrice,
    goalChosen: raw.goalChosen === true,
    rule: pick(raw.rule, [0, 1, 2, 3] as const, DEFAULT_PLAN.rule),
    stage: pick(raw.stage, ["verify", "setup", null] as const, null),
  }
}

export function PlanProvider({ children }: { children: ReactNode }) {
  const [plan, setPlan] = useState<Plan>(readPlan)
  // Written through at once, not on the next render: the Google button leaves the
  // page straight after recording where the visitor was going.
  const current = useRef(plan)

  const update = useCallback((change: (prev: Plan) => Plan) => {
    const next = change(current.current)
    current.current = next
    writeStored(STORAGE_REGISTRY.publicPlan, next)
    setPlan(next)
  }, [])

  const clear = useCallback(() => {
    current.current = DEFAULT_PLAN
    removeStored(STORAGE_REGISTRY.publicPlan)
    setPlan(DEFAULT_PLAN)
  }, [])

  const value = useMemo(() => ({ plan, update, clear }), [plan, update, clear])
  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>
}

export function usePlan(): PlanState {
  const ctx = useContext(PlanContext)
  if (!ctx) throw new Error("usePlan must be used inside PlanProvider")
  return ctx
}
