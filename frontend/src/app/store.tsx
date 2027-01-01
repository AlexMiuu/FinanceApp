import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import {
  ACCOUNT_ANCHOR,
  HISTORY,
  PARTNER_DAILY,
  PERSONAL,
  SALARY,
  SHARED,
  TODAY,
} from "@/domain/fixtures/november"
import type { Bani, CategoryKey, Expense, Income, ISODate, LimitStep, PendingLimit, StatementRow } from "@/domain"
import { lei, ownShare } from "@/domain"
import type { FirstDay } from "./firstDay"

/**
 * The app's data, and every action that changes it.
 *
 * It is a mock: the whole thing is the November fixture in memory, so the screens
 * can be compared number for number with the design (today is Sat 14 Nov 2026,
 * the limit is 310 lei). BUILD-PLAN step 9 replaces the bodies of these actions
 * with the real services; the shape of this interface is what the screens are
 * written against, and `handoff/docs/API-NEEDS.md` lists what the backend still
 * has to grow for that. Nothing here is persisted — a reload starts the sample
 * month again.
 *
 * Every action that changes money, sharing or the limit returns the function that
 * reverses it, because the product has Undo instead of confirm. The caller hands
 * that straight to the toast.
 */

export type Undo = () => void

export type SharingState = "nobody" | "invited" | "joined" | "active"

export interface Target {
  id: string
  name: string
  total: Bani
  saved: Bani
}

export interface ImportSummary {
  file: string
  count: number
  total: Bani
  ids: string[]
}

export interface AppData {
  today: ISODate
  /** My ledger: what Home, Activity and Insights count. */
  personal: Expense[]
  /** Costs split with the partner. Drives the Shared page and `settlement()`. */
  shared: Expense[]
  income: Income[]
  limitHistory: LimitStep[]
  pendingLimit: PendingLimit | null
  /** "What your bank shows today", typed once. */
  accountAnchor: Bani
  /** Ids added since the anchor was typed; they are what moves the account from it. */
  sinceAnchorExpenseIds: string[]
  sinceAnchorIncomeIds: string[]
  /** The first-run balance question is asked until it is answered, once. */
  balanceConfirmed: boolean
  sharing: SharingState
  partnerName: string
  /** The partner's own daily totals, never their entries (OPEN-QUESTIONS #1). */
  partnerDaily: Record<ISODate, Bani>
  /** Every entry ever added, which numbers the next one on Add (OPEN-QUESTIONS #14). */
  entriesEver: number
  targets: Target[]
  /** Money already moved out of what was kept under the limit, into targets. */
  putAside: Bani
  /** 0 means no limit. Not in the design's fixture — see the note on CATEGORY_LIMITS. */
  categoryLimits: Record<CategoryKey, Bani>
  eveningReminder: boolean
  lastImport: ImportSummary | null
  /** Ids marked "Repeat every month". Creating the repeats is server work. */
  repeating: string[]
}

/** Monthly category limits as the design prototype seeds them. 0 means no limit. */
const CATEGORY_LIMITS: Record<CategoryKey, Bani> = {
  food: lei(1400),
  transport: lei(500),
  home: lei(600),
  fun: lei(500),
  health: 0,
  other: 0,
}

/** A sharing state other than the sample's, for checking each one against its screenshot. */
export type SharingVariant = SharingState | "even"

function initialData(variant: SharingVariant = "active"): AppData {
  const sharing: SharingState = variant === "even" ? "active" : variant
  // Nothing is shared until a partner has joined and something has been split.
  const connected = variant === "active" || variant === "even"
  return {
    today: TODAY,
    personal: [...PERSONAL],
    shared: connected ? SHARED.map((e) => (variant === "even" ? { ...e, settled: true } : e)) : [],
    income: [SALARY],
    limitHistory: [...HISTORY],
    pendingLimit: null,
    accountAnchor: ACCOUNT_ANCHOR,
    sinceAnchorExpenseIds: [],
    sinceAnchorIncomeIds: [],
    balanceConfirmed: false,
    sharing,
    partnerName: "Mihai",
    partnerDaily: connected ? { ...PARTNER_DAILY } : {},
    entriesEver: 52,
    targets: [{ id: "t1", name: "Winter coat", total: lei(1200), saved: lei(450) }],
    putAside: 0,
    categoryLimits: { ...CATEGORY_LIMITS },
    eveningReminder: false,
    lastImport: null,
    repeating: [],
  }
}

export interface ExpenseDraft {
  date: ISODate
  name: string
  category: CategoryKey
  amount: Bani
  shared?: boolean
  repeats?: boolean
}

export interface AppActions {
  addExpense: (draft: ExpenseDraft) => { expense: Expense; undo: Undo }
  editExpense: (id: string, draft: ExpenseDraft) => Undo
  deleteExpense: (id: string) => Undo
  addIncome: (name: string, amount: Bani, date: ISODate) => Undo
  setAccountBalance: (amount: Bani) => Undo
  confirmBalance: () => void
  importRows: (rows: StatementRow[], file: string) => { summary: ImportSummary; undo: Undo }
  undoLastImport: () => void
  dismissImportBanner: () => void
  markAllSettled: () => Undo
  invitePartner: () => Undo
  cancelInvite: () => Undo
  scheduleLimitChange: (pending: PendingLimit | null) => Undo
  putAsideFor: (targetId: string, amount: Bani) => Undo
  addTarget: (name: string, total: Bani) => Undo
  setCategoryLimit: (key: CategoryKey, limit: Bani) => void
  setEveningReminder: (on: boolean) => void
}

const StoreContext = createContext<{ data: AppData; actions: AppActions } | null>(null)

/** The partner's half of a cost I split. It counts toward their day in the shared view. */
const partnerHalf = (e: Expense): Bani => (e.shared && (e.paidBy ?? "me") === "me" ? e.amount - ownShare(e) : 0)

/** Takes `before`'s half off the partner's day and puts `after`'s on, for any add, edit or delete. */
function movePartnerHalf(daily: AppData["partnerDaily"], before?: Expense, after?: Expense): AppData["partnerDaily"] {
  const off = before ? partnerHalf(before) : 0
  const on = after ? partnerHalf(after) : 0
  if (off === 0 && on === 0) return daily
  const next = { ...daily }
  if (before && off) next[before.date] = (next[before.date] ?? 0) - off
  if (after && on) next[after.date] = (next[after.date] ?? 0) + on
  return next
}

let nextId = 0
const newId = (prefix: string) => `${prefix}-${(nextId += 1)}`

/**
 * First-day setup, applied on top of the sample month. The limit starts today, not
 * next Monday: setting it for the first time is the one immediate limit change.
 */
function withFirstDay(data: AppData, firstDay: FirstDay): AppData {
  return {
    ...data,
    limitHistory: [...data.limitHistory.filter((step) => step.from < data.today), { from: data.today, perDay: firstDay.limit }],
    pendingLimit: null,
    accountAnchor: firstDay.bank,
    sinceAnchorExpenseIds: [],
    sinceAnchorIncomeIds: [],
    // Setup asked for the balance, so Home never shows the first-run balance card.
    balanceConfirmed: true,
    categoryLimits: { ...firstDay.categoryLimits },
    targets: firstDay.goal
      ? [...data.targets, { id: newId("t"), name: firstDay.goal.name, total: firstDay.goal.total, saved: 0 }]
      : data.targets,
  }
}

export function StoreProvider({
  children,
  sharing,
  firstDay,
}: {
  children: ReactNode
  sharing?: SharingVariant
  firstDay?: FirstDay
}) {
  const [data, setData] = useState<AppData>(() =>
    firstDay ? withFirstDay(initialData(sharing), firstDay) : initialData(sharing)
  )

  /**
   * Applies a change and returns its reverse. Only the fields the change touched are
   * put back, so undoing one thing cannot roll back an unrelated one made since.
   */
  const withUndo = useCallback((change: (prev: AppData) => AppData): Undo => {
    let before: Partial<AppData> = {}
    setData((prev) => {
      const next = change(prev)
      const touched = (Object.keys(next) as Array<keyof AppData>).filter((key) => next[key] !== prev[key])
      before = Object.fromEntries(touched.map((key) => [key, prev[key]])) as Partial<AppData>
      return next
    })
    return () => setData((current) => ({ ...current, ...before }))
  }, [])

  const actions = useMemo<AppActions>(() => {
    return {
      addExpense(draft) {
        const expense: Expense = {
          id: newId("x"),
          date: draft.date,
          name: draft.name,
          category: draft.category,
          amount: draft.amount,
          source: "typed",
          ...(draft.shared ? { shared: true as const, paidBy: "me" as const } : {}),
        }
        const undo = withUndo((prev) => ({
          ...prev,
          // A split expense lands in both lists on purpose: `ownShare` halves it
          // against my day, and `settlement` counts the whole amount I paid.
          // TODO(decision #2): the four shared expenses in the fixture are in the
          // shared list only, which is what the prototype does and what the golden
          // numbers assume. New ones follow the written rule instead.
          personal: [...prev.personal, expense],
          // Newest first, which is how the Shared page lists them.
          shared: draft.shared ? [expense, ...prev.shared] : prev.shared,
          // The first split is what turns a joined partner into an active one.
          sharing: draft.shared && prev.sharing === "joined" ? "active" : prev.sharing,
          repeating: draft.repeats ? [...prev.repeating, expense.id] : prev.repeating,
          partnerDaily: movePartnerHalf(prev.partnerDaily, undefined, expense),
          sinceAnchorExpenseIds: [...prev.sinceAnchorExpenseIds, expense.id],
          entriesEver: prev.entriesEver + 1,
        }))
        return { expense, undo }
      },

      editExpense(id, draft) {
        return withUndo((prev) => {
          const patch = (e: Expense): Expense =>
            e.id === id
              ? { ...e, date: draft.date, name: draft.name, category: draft.category, amount: draft.amount }
              : e
          const before = prev.personal.find((e) => e.id === id)
          return {
            ...prev,
            personal: prev.personal.map(patch),
            shared: prev.shared.map(patch),
            partnerDaily: movePartnerHalf(prev.partnerDaily, before, before && patch(before)),
          }
        })
      },

      deleteExpense(id) {
        return withUndo((prev) => ({
          ...prev,
          personal: prev.personal.filter((e) => e.id !== id),
          shared: prev.shared.filter((e) => e.id !== id),
          sinceAnchorExpenseIds: prev.sinceAnchorExpenseIds.filter((x) => x !== id),
          partnerDaily: movePartnerHalf(prev.partnerDaily, prev.personal.find((e) => e.id === id)),
        }))
      },

      addIncome(name, amount, date) {
        const income: Income = { id: newId("inc"), date, name, amount }
        return withUndo((prev) => ({
          ...prev,
          income: [...prev.income, income],
          sinceAnchorIncomeIds: [...prev.sinceAnchorIncomeIds, income.id],
          entriesEver: prev.entriesEver + 1,
        }))
      },

      setAccountBalance(amount) {
        // The anchor is "what the bank shows today", so everything counted against
        // the old one is spent: the since-lists start again from here.
        return withUndo((prev) => ({
          ...prev,
          accountAnchor: amount,
          sinceAnchorExpenseIds: [],
          sinceAnchorIncomeIds: [],
          balanceConfirmed: true,
        }))
      },

      confirmBalance() {
        setData((prev) => ({ ...prev, balanceConfirmed: true }))
      },

      importRows(rows, file) {
        const added: Expense[] = rows
          .filter((r) => r.on && !r.credit)
          .map((r) => ({
            id: newId("imp"),
            date: r.date,
            name: r.name,
            category: r.category,
            amount: r.amount,
            source: "statement" as const,
          }))
        const summary: ImportSummary = {
          file,
          count: added.length,
          total: added.reduce((t, e) => t + e.amount, 0),
          ids: added.map((e) => e.id),
        }
        const undo = withUndo((prev) => ({
          ...prev,
          personal: [...prev.personal, ...added],
          sinceAnchorExpenseIds: [...prev.sinceAnchorExpenseIds, ...summary.ids],
          entriesEver: prev.entriesEver + summary.count,
          lastImport: summary,
        }))
        return { summary, undo }
      },

      undoLastImport() {
        setData((prev) => {
          if (!prev.lastImport) return prev
          const doomed = new Set(prev.lastImport.ids)
          return {
            ...prev,
            personal: prev.personal.filter((e) => !doomed.has(e.id)),
            sinceAnchorExpenseIds: prev.sinceAnchorExpenseIds.filter((id) => !doomed.has(id)),
            lastImport: null,
          }
        })
      },

      dismissImportBanner() {
        setData((prev) => ({ ...prev, lastImport: null }))
      },

      markAllSettled() {
        return withUndo((prev) => ({
          ...prev,
          shared: prev.shared.map((e) => ({ ...e, settled: true })),
        }))
      },

      invitePartner() {
        return withUndo((prev) => ({ ...prev, sharing: "invited" }))
      },

      cancelInvite() {
        return withUndo((prev) => ({ ...prev, sharing: "nobody" }))
      },

      scheduleLimitChange(pending) {
        return withUndo((prev) => ({ ...prev, pendingLimit: pending }))
      },

      putAsideFor(targetId, amount) {
        return withUndo((prev) => ({
          ...prev,
          putAside: prev.putAside + amount,
          targets: prev.targets.map((t) => (t.id === targetId ? { ...t, saved: t.saved + amount } : t)),
        }))
      },

      addTarget(name, total) {
        return withUndo((prev) => ({
          ...prev,
          targets: [...prev.targets, { id: newId("t"), name, total, saved: 0 }],
        }))
      },

      setCategoryLimit(key, limit) {
        setData((prev) => ({ ...prev, categoryLimits: { ...prev.categoryLimits, [key]: limit } }))
      },

      setEveningReminder(on) {
        setData((prev) => ({ ...prev, eveningReminder: on }))
      },
    }
  }, [withUndo])

  const value = useMemo(() => ({ data, actions }), [data, actions])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error("useStore must be used inside StoreProvider")
  return ctx
}
