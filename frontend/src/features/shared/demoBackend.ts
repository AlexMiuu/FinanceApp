import { addDays, lei, type Bani, type ISODate } from "@/domain"
import { ApiError } from "@/lib/api"
import type {
  Balance,
  Contribution,
  Incomes,
  Inbox,
  Invitation,
  Partnership,
  Person,
  Proposal,
  ProposalKind,
  SharedExpense,
  SharedGoal,
  SharingBackend,
} from "@/lib/sharingApi"
import type { SharingVariant } from "@/app/store"

/**
 * Development only (?demo): the sharing server in memory, following the same rules — consent for
 * anything shared, splits in basis points with the payer taking the odd bani, money in and out of
 * goals logged and reversible — so every state of the Shared screen can be seen without a backend.
 * The partner never answers; what waits on them stays waiting.
 */

const ME: Person = { userId: "me", name: "Ana Ionescu" }
const PARTNER: Person = { userId: "mihai", name: "Mihai" }
const WHOLE = 10_000

type Row = {
  id: string
  amount: Bani
  category: string
  note: string | null
  occurredOn: ISODate
  paidBy: "me" | "mihai"
  createdBy: "me" | "mihai"
  status: "PROPOSED" | "ACTIVE" | "DECLINED" | "DELETED"
  shares: Record<string, number> | null
  settled: boolean
}

type GoalRow = { id: string; name: string; target: Bani; status: SharedGoal["status"] | "DECLINED" | "WITHDRAWN"; createdBy: string; createdAt: string; closedAt: string | null }
type Entry = { id: string; goalId: string; by: "me" | "mihai"; kind: Contribution["kind"]; amount: Bani; reversesId: string | null; note: string | null; createdAt: string }
type Ask = { id: string; kind: ProposalKind; by: "me" | "mihai"; expenseId: string | null; goalId: string | null; payload: Proposal["payload"]; status: "PENDING" | "ACCEPTED" | "DECLINED" | "WITHDRAWN"; createdAt: string }

let seq = 0
const id = (prefix: string) => `${prefix}-${++seq}`
const fail = (status: number, message: string): never => {
  throw new ApiError(status, message)
}
const person = (who: string): Person => (who === "me" ? ME : PARTNER)
/** Noon Bucharest time on a day, as the server would stamp it. */
const at = (day: ISODate) => `${day}T10:00:00Z`

function amounts(total: Bani, payer: string, bp: Record<string, number>): Record<string, Bani> {
  const out: Record<string, Bani> = {}
  let assigned = 0
  for (const [who, share] of Object.entries(bp)) {
    if (who === payer) continue
    out[who] = Math.floor((total * share) / WHOLE)
    assigned += out[who]
  }
  out[payer] = total - assigned
  return out
}

export function createDemoBackend(variant: SharingVariant = "active", today: ISODate): SharingBackend {
  const state = {
    status: (variant === "nobody" ? "NONE" : variant === "invited" ? "INVITED" : "ACTIVE") as Partnership["status"],
    code: "7K2QF-M9XRT",
    expenses: [] as Row[],
    goals: [] as GoalRow[],
    log: [] as Entry[],
    asks: [] as Ask[],
    sent: variant === "invited" ? [{ id: id("inv"), to: "Mihai" }] : ([] as Array<{ id: string; to: string }>),
  }

  const day = (offset: number) => addDays(today, offset)
  const addExpense = (amount: number, note: string, category: string, paidBy: "me" | "mihai", offset: number, myBp = 5000, settled = false) => {
    const shares = { me: myBp, mihai: WHOLE - myBp }
    state.expenses.push({ id: id("x"), amount: lei(amount), category, note, occurredOn: day(offset), paidBy, createdBy: paidBy, status: "ACTIVE", shares, settled })
  }

  if (variant === "active" || variant === "even") {
    const settled = variant === "even"
    addExpense(320, "Groceries", "food", "me", -1, 5000, settled)
    addExpense(410, "Internet and power", "home", "mihai", -4, 4000, settled)
    addExpense(180, "Dinner out", "fun", "me", -6, 5000, settled)
    addExpense(2400, "Rent", "home", "mihai", -13, 4000, settled)
  }
  if (variant === "active") {
    // One waits on Ana: Mihai's taxi.
    const taxi: Row = { id: id("x"), amount: lei(46), category: "transport", note: "Taxi home", occurredOn: day(0), paidBy: "mihai", createdBy: "mihai", status: "PROPOSED", shares: null, settled: false }
    state.expenses.push(taxi)
    state.asks.push({ id: id("p"), kind: "CREATE_EXPENSE", by: "mihai", expenseId: taxi.id, goalId: null, payload: { sharesBp: { me: 5000, mihai: 5000 } }, status: "PENDING", createdAt: at(day(0)) })
  }
  if (variant === "active" || variant === "even") {
    const seaside: GoalRow = { id: id("g"), name: "Seaside in June", target: lei(3000), status: "ACTIVE", createdBy: "me", createdAt: at(day(-120)), closedAt: null }
    const coat: GoalRow = { id: id("g"), name: "New sofa", target: lei(2500), status: "ACTIVE", createdBy: "mihai", createdAt: at(day(-60)), closedAt: null }
    state.goals.push(seaside, coat)
    const put = (goal: GoalRow, by: "me" | "mihai", amount: number, offset: number, kind: Entry["kind"] = "DEPOSIT", reverses: string | null = null) => {
      const entry: Entry = { id: id("c"), goalId: goal.id, by, kind, amount: lei(amount), reversesId: reverses, note: null, createdAt: at(day(offset)) }
      state.log.push(entry)
      return entry
    }
    // A few months of saving, so week, month and year all have something to show.
    for (let m = 4; m >= 0; m -= 1) {
      put(seaside, "me", 150, -30 * m - 2)
      put(seaside, "mihai", 100, -30 * m - 5)
      if (m % 2 === 0) put(coat, "mihai", 200, -30 * m - 8)
    }
    put(coat, "me", 120, -3)
    const slip = put(seaside, "me", 500, -2)
    put(seaside, "me", 500, -2, "REVERSAL", slip.id)
    put(seaside, "mihai", 80, -1, "WITHDRAWAL")
    put(seaside, "me", 60, 0)
  }

  const partnerSide = (): Person | null => (state.status === "ACTIVE" ? PARTNER : null)
  const requireActive = () => {
    if (state.status !== "ACTIVE") fail(409, "You are not sharing with anyone")
  }
  const pendingFor = (expenseId: string | null, goalId: string | null) =>
    state.asks.find((a) => a.status === "PENDING" && ((expenseId && a.expenseId === expenseId) || (goalId && a.goalId === goalId))) ?? null

  function proposalDto(a: Ask): Proposal {
    const x = a.expenseId ? state.expenses.find((e) => e.id === a.expenseId) : null
    const g = a.goalId ? state.goals.find((e) => e.id === a.goalId) : null
    return {
      id: a.id,
      kind: a.kind,
      status: a.status,
      proposedBy: person(a.by),
      mine: a.by === "me",
      payload: a.payload,
      expense: x ? { id: x.id, amount: x.amount, category: x.category, note: x.note, occurredOn: x.occurredOn, paidByMe: x.paidBy === "me" } : null,
      goal: g ? { id: g.id, name: g.name, target: g.target } : null,
      createdAt: a.createdAt,
      decidedAt: null,
    }
  }

  function expenseDto(x: Row): SharedExpense {
    const shareAmounts = x.shares ? amounts(x.amount, x.paidBy, x.shares) : {}
    const myCharge =
      x.status === "ACTIVE" ? shareAmounts.me ?? 0 : (x.status === "PROPOSED" || x.status === "DECLINED") && x.paidBy === "me" && x.createdBy === "me" ? x.amount : 0
    const ask = pendingFor(x.id, null)
    return {
      id: x.id,
      amount: x.amount,
      category: x.category,
      note: x.note,
      occurredOn: x.occurredOn,
      paidBy: person(x.paidBy),
      paidByMe: x.paidBy === "me",
      status: x.status as SharedExpense["status"],
      createdByMe: x.createdBy === "me",
      shares: x.shares && x.status === "ACTIVE"
        ? Object.entries(x.shares).map(([who, bp]) => ({ userId: person(who).userId, shareBp: bp, amount: shareAmounts[who] }))
        : [],
      myCharge,
      settled: x.settled,
      pendingProposal: ask ? proposalDto(ask) : null,
    }
  }

  function open() {
    return state.expenses.filter((x) => x.status === "ACTIVE" && !x.settled)
  }

  function owedToMe(): Bani {
    let net = 0
    for (const x of open()) {
      const parts = amounts(x.amount, x.paidBy, x.shares ?? { me: 5000, mihai: 5000 })
      if (x.paidBy === "me") net += x.amount
      net -= parts.me
    }
    return net
  }

  function signed(e: Entry): Bani {
    if (e.kind === "DEPOSIT") return e.amount
    if (e.kind === "WITHDRAWAL") return -e.amount
    const original = state.log.find((o) => o.id === e.reversesId)
    return original ? -signed(original) : 0
  }

  const netOf = (goalId: string, who: string) =>
    state.log.filter((e) => e.goalId === goalId && e.by === who).reduce((s, e) => s + signed(e), 0)

  function ask(kind: ProposalKind, expenseId: string | null, goalId: string | null, payload: Proposal["payload"] = {}) {
    state.asks.push({ id: id("p"), kind, by: "me", expenseId, goalId, payload, status: "PENDING", createdAt: new Date().toISOString() })
  }

  const settle = <T,>(value: T) => Promise.resolve(value)

  return {
    code: () => settle({ code: state.code, rotatedAt: at(today) }),
    rotateCode: () => {
      state.code = "Q4W8N-2HJ6P"
      return settle({ code: state.code, rotatedAt: new Date().toISOString() })
    },
    partnership: () =>
      settle({
        status: state.status,
        partnershipId: state.status === "ACTIVE" ? "demo" : null,
        partner: partnerSide(),
        since: state.status === "ACTIVE" ? at(day(-140)) : null,
        sentInvitations: state.sent.map((s): Invitation => ({ id: s.id, direction: "outgoing", from: ME, to: { userId: "mihai", name: s.to }, status: "PENDING", createdAt: at(today), expiresAt: at(day(14)) })),
      }),
    leave: () => {
      requireActive()
      state.status = "NONE"
      state.expenses = []
      state.goals = []
      state.log = []
      state.asks = []
      return settle(undefined)
    },
    inbox: () => {
      const pending = state.status === "ACTIVE" ? state.asks.filter((a) => a.status === "PENDING") : []
      const awaitingMe = pending.filter((a) => a.by !== "me").map(proposalDto)
      const inbox: Inbox = {
        invitations: [],
        awaitingMe,
        sentInvitations: [],
        awaitingPartner: pending.filter((a) => a.by === "me").map(proposalDto),
        count: awaitingMe.length,
      }
      return settle(inbox)
    },
    invite: (code) => {
      if (code.replace(/[^0-9A-Za-z]/g, "").length !== 10) fail(400, "That is not an invite code")
      if (code.replace(/[^0-9A-Za-z]/g, "").toUpperCase() === state.code.replace("-", "")) fail(400, "That is your own code")
      const sent = { id: id("inv"), to: "Mihai" }
      state.sent.push(sent)
      state.status = "INVITED"
      return settle({ id: sent.id, direction: "outgoing", from: ME, to: PARTNER, status: "PENDING", createdAt: new Date().toISOString(), expiresAt: at(day(14)) } as Invitation)
    },
    acceptInvitation: () => settle(undefined),
    declineInvitation: () => settle(undefined),
    cancelInvitation: (invitationId) => {
      state.sent = state.sent.filter((s) => s.id !== invitationId)
      if (state.sent.length === 0) state.status = "NONE"
      return settle(undefined)
    },
    expenses: () => {
      requireActive()
      return settle(
        state.expenses
          .filter((x) => x.status !== "DELETED")
          .sort((a, b) => (a.occurredOn < b.occurredOn ? 1 : -1))
          .map(expenseDto)
      )
    },
    proposeExpense: (draft) => {
      requireActive()
      const payer = draft.paidBy === "me" ? "me" : "mihai"
      const myBp = draft.myShareBp ?? 5000
      const row: Row = { id: id("x"), amount: draft.amount, category: draft.category, note: draft.note, occurredOn: draft.occurredOn, paidBy: payer, createdBy: "me", status: "PROPOSED", shares: null, settled: false }
      state.expenses.push(row)
      ask("CREATE_EXPENSE", row.id, null, { sharesBp: { me: myBp, mihai: WHOLE - myBp } })
      return settle(expenseDto(row))
    },
    proposeDeletion: (expenseId) => {
      if (pendingFor(expenseId, null)) fail(409, "There is already an open proposal about this expense")
      ask("DELETE_EXPENSE", expenseId, null)
      return settle(undefined)
    },
    proposeSplit: (expenseId, myShareBp) => {
      if (pendingFor(expenseId, null)) fail(409, "There is already an open proposal about this expense")
      ask("CHANGE_SPLIT", expenseId, null, { sharesBp: { me: myShareBp, mihai: WHOLE - myShareBp } })
      return settle(undefined)
    },
    removeDeclined: (expenseId) => {
      const x = state.expenses.find((e) => e.id === expenseId)
      if (x) x.status = "DELETED"
      return settle(undefined)
    },
    accept: (proposalId) => {
      const a = state.asks.find((p) => p.id === proposalId)
      if (!a || a.status !== "PENDING") return fail(409, "That proposal has already been decided")
      a.status = "ACCEPTED"
      const x = a.expenseId ? state.expenses.find((e) => e.id === a.expenseId) : undefined
      const g = a.goalId ? state.goals.find((e) => e.id === a.goalId) : undefined
      if (a.kind === "CREATE_EXPENSE" && x) Object.assign(x, { status: "ACTIVE", shares: a.payload.sharesBp })
      if (a.kind === "CHANGE_SPLIT" && x) x.shares = a.payload.sharesBp ?? x.shares
      if (a.kind === "DELETE_EXPENSE" && x) x.status = "DELETED"
      if (a.kind === "SETTLE") open().forEach((e) => (e.settled = true))
      if (a.kind === "CREATE_GOAL" && g) g.status = "ACTIVE"
      if (a.kind === "CLOSE_GOAL" && g) Object.assign(g, { status: "CLOSED", closedAt: new Date().toISOString() })
      return settle(undefined)
    },
    decline: (proposalId) => {
      const a = state.asks.find((p) => p.id === proposalId)
      if (!a || a.status !== "PENDING") return fail(409, "That proposal has already been decided")
      a.status = "DECLINED"
      const x = a.expenseId ? state.expenses.find((e) => e.id === a.expenseId) : undefined
      if (a.kind === "CREATE_EXPENSE" && x) x.status = "DECLINED"
      const g = a.goalId ? state.goals.find((e) => e.id === a.goalId) : undefined
      if (a.kind === "CREATE_GOAL" && g) g.status = "DECLINED"
      return settle(undefined)
    },
    withdraw: (proposalId) => {
      const a = state.asks.find((p) => p.id === proposalId)
      if (!a || a.status !== "PENDING") return fail(409, "That proposal has already been decided")
      a.status = "WITHDRAWN"
      const x = a.expenseId ? state.expenses.find((e) => e.id === a.expenseId) : undefined
      if (a.kind === "CREATE_EXPENSE" && x) x.status = "DELETED"
      const g = a.goalId ? state.goals.find((e) => e.id === a.goalId) : undefined
      if (a.kind === "CREATE_GOAL" && g) g.status = "WITHDRAWN"
      return settle(undefined)
    },
    balance: () => {
      requireActive()
      const pending = state.asks.find((a) => a.kind === "SETTLE" && a.status === "PENDING")
      const balance: Balance = { owedToMe: owedToMe(), openExpenses: open().length, partner: PARTNER, pendingSettlement: pending ? proposalDto(pending) : null, lastSettlementId: null }
      return settle(balance)
    },
    proposeSettlement: () => {
      if (open().length === 0) fail(409, "Nothing to settle")
      if (state.asks.some((a) => a.kind === "SETTLE" && a.status === "PENDING")) fail(409, "A settle-up is already waiting for an answer")
      const owed = owedToMe()
      ask("SETTLE", null, null, { amount: Math.abs(owed), fromUser: owed >= 0 ? "mihai" : "me", toUser: owed >= 0 ? "me" : "mihai" })
      return settle(undefined)
    },
    incomes: () =>
      settle({
        mine: { monthlyIncome: lei(4680), updatedAt: at(today) },
        partner: PARTNER,
        partnerIncome: { monthlyIncome: lei(7400), updatedAt: at(today) },
      } as Incomes),
    splitSuggestion: () => settle({ myShareBp: 4000, partnerShareBp: 6000, basis: "INCOME" as const }),
    goals: () => {
      requireActive()
      return settle(
        state.goals
          .filter((g) => g.status === "PROPOSED" || g.status === "ACTIVE" || g.status === "CLOSED")
          .map((g): SharedGoal => {
            const mine = netOf(g.id, "me")
            const partners = netOf(g.id, "mihai")
            const pending = pendingFor(null, g.id)
            return { id: g.id, name: g.name, target: g.target, status: g.status as SharedGoal["status"], createdByMe: g.createdBy === "me", saved: mine + partners, mine, partners, pendingProposal: pending ? proposalDto(pending) : null, createdAt: g.createdAt, closedAt: g.closedAt }
          })
      )
    },
    proposeGoal: (name, target) => {
      const g: GoalRow = { id: id("g"), name, target, status: "PROPOSED", createdBy: "me", createdAt: new Date().toISOString(), closedAt: null }
      state.goals.push(g)
      ask("CREATE_GOAL", null, g.id, { name, target })
      return settle(undefined)
    },
    proposeCloseGoal: (goalId) => {
      if (pendingFor(null, goalId)) fail(409, "There is already an open proposal about this goal")
      ask("CLOSE_GOAL", null, goalId)
      return settle(undefined)
    },
    contribute: (goalId, amount, kind, note) => {
      if (pendingFor(null, goalId)) fail(409, "Closing this goal is waiting for an answer. Answer it first")
      if (kind === "WITHDRAWAL" && amount > netOf(goalId, "me")) fail(409, "You can take out at most what you put in")
      state.log.push({ id: id("c"), goalId, by: "me", kind, amount, reversesId: null, note, createdAt: new Date().toISOString() })
      return settle(undefined)
    },
    reverse: (goalId, contributionId) => {
      const original = state.log.find((e) => e.id === contributionId)
      if (!original || original.by !== "me") return fail(403, "Only the person who wrote an entry can reverse it")
      if (state.log.some((e) => e.reversesId === contributionId)) fail(409, "That entry is already reversed")
      if (original.kind === "DEPOSIT" && netOf(goalId, "me") - original.amount < 0) fail(409, "You have already taken that money out")
      state.log.push({ id: id("c"), goalId, by: "me", kind: "REVERSAL", amount: original.amount, reversesId: original.id, note: null, createdAt: new Date().toISOString() })
      return settle(undefined)
    },
    contributions: (from, to, goalId) => {
      requireActive()
      const reversed = new Set(state.log.filter((e) => e.kind === "REVERSAL").map((e) => e.reversesId))
      return settle(
        state.log
          .filter((e) => e.createdAt.slice(0, 10) >= from && e.createdAt.slice(0, 10) < to && (!goalId || e.goalId === goalId))
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
          .map((e): Contribution => ({
            id: e.id,
            goalId: e.goalId,
            goalName: state.goals.find((g) => g.id === e.goalId)?.name ?? "",
            by: person(e.by),
            mine: e.by === "me",
            kind: e.kind,
            amount: e.amount,
            signedAmount: signed(e),
            reversesId: e.reversesId,
            reversed: reversed.has(e.id),
            note: e.note,
            createdAt: e.createdAt,
          }))
      )
    },
  }
}
