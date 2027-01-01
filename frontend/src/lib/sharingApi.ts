import { api } from "./api"
import type { Bani, ISODate } from "@/domain"

/**
 * sharing-service, as the Shared screen uses it (docs/shared-design.md §6a). Money is bani;
 * shares are basis points (0–10 000). Everything is said from the caller's side: `mine`,
 * `paidByMe`, `owedToMe`.
 */

export type Person = { userId: string; name: string }

export type Invitation = {
  id: string
  direction: "incoming" | "outgoing"
  from: Person
  to: Person
  status: string
  createdAt: string
  expiresAt: string
}

export type Partnership = {
  status: "NONE" | "INVITED" | "ACTIVE"
  partnershipId: string | null
  partner: Person | null
  since: string | null
  sentInvitations: Invitation[]
}

export type ProposalKind = "CREATE_EXPENSE" | "DELETE_EXPENSE" | "CHANGE_SPLIT" | "SETTLE" | "CREATE_GOAL" | "CLOSE_GOAL"

export type Proposal = {
  id: string
  kind: ProposalKind
  status: string
  proposedBy: Person
  mine: boolean
  payload: {
    sharesBp?: Record<string, number>
    amount?: Bani
    fromUser?: string
    toUser?: string
    expenseIds?: string[]
    name?: string
    target?: Bani
  }
  expense: { id: string; amount: Bani; category: string; note: string | null; occurredOn: ISODate; paidByMe: boolean } | null
  goal: { id: string; name: string; target: Bani } | null
  createdAt: string
  decidedAt: string | null
}

export type Share = { userId: string; shareBp: number; amount: Bani }

export type SharedExpense = {
  id: string
  amount: Bani
  category: string
  note: string | null
  occurredOn: ISODate
  paidBy: Person
  paidByMe: boolean
  status: "PROPOSED" | "ACTIVE" | "DECLINED"
  createdByMe: boolean
  shares: Share[]
  myCharge: Bani
  settled: boolean
  pendingProposal: Proposal | null
}

export type Inbox = {
  invitations: Invitation[]
  awaitingMe: Proposal[]
  sentInvitations: Invitation[]
  awaitingPartner: Proposal[]
  count: number
}

export type Balance = {
  owedToMe: Bani
  openExpenses: number
  partner: Person
  pendingSettlement: Proposal | null
  lastSettlementId: string | null
}

export type Incomes = {
  mine: { monthlyIncome: Bani | null; updatedAt: string | null }
  partner: Person
  partnerIncome: { monthlyIncome: Bani | null; updatedAt: string | null }
}

export type SplitSuggestion = { myShareBp: number; partnerShareBp: number; basis: "INCOME" | "EQUAL" }

export type SharedGoal = {
  id: string
  name: string
  target: Bani
  status: "PROPOSED" | "ACTIVE" | "CLOSED"
  createdByMe: boolean
  saved: Bani
  mine: Bani
  partners: Bani
  pendingProposal: Proposal | null
  createdAt: string
  closedAt: string | null
}

export type Contribution = {
  id: string
  goalId: string
  goalName: string
  by: Person
  mine: boolean
  kind: "DEPOSIT" | "WITHDRAWAL" | "REVERSAL"
  amount: Bani
  signedAmount: Bani
  reversesId: string | null
  reversed: boolean
  note: string | null
  createdAt: string
}

export type NewSharedExpense = {
  amount: Bani
  category: string
  note: string | null
  occurredOn: ISODate
  paidBy: "me" | "partner"
  myShareBp: number | null
}

/** Everything the Shared screen can ask of the server. The demo (?demo) implements the same. */
export interface SharingBackend {
  code(): Promise<{ code: string; rotatedAt: string }>
  rotateCode(): Promise<{ code: string; rotatedAt: string }>
  partnership(): Promise<Partnership>
  leave(): Promise<void>
  inbox(): Promise<Inbox>
  invite(code: string): Promise<Invitation>
  acceptInvitation(id: string): Promise<void>
  declineInvitation(id: string): Promise<void>
  cancelInvitation(id: string): Promise<void>
  expenses(): Promise<SharedExpense[]>
  proposeExpense(draft: NewSharedExpense): Promise<SharedExpense>
  proposeDeletion(expenseId: string): Promise<void>
  proposeSplit(expenseId: string, myShareBp: number): Promise<void>
  removeDeclined(expenseId: string): Promise<void>
  accept(proposalId: string): Promise<void>
  decline(proposalId: string): Promise<void>
  withdraw(proposalId: string): Promise<void>
  balance(): Promise<Balance>
  proposeSettlement(): Promise<void>
  incomes(): Promise<Incomes>
  splitSuggestion(): Promise<SplitSuggestion>
  goals(): Promise<SharedGoal[]>
  proposeGoal(name: string, target: Bani): Promise<void>
  proposeCloseGoal(goalId: string): Promise<void>
  contribute(goalId: string, amount: Bani, kind: "DEPOSIT" | "WITHDRAWAL", note: string | null): Promise<void>
  reverse(goalId: string, contributionId: string): Promise<void>
  /** [from, to) in local dates, optionally one goal. */
  contributions(from: ISODate, to: ISODate, goalId: string | null): Promise<Contribution[]>
}

const BASE = "/api/v1/sharing"
const post = <T,>(path: string, body?: unknown) =>
  api<T>(BASE + path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) })

/** The real server, through the gateway. */
export const sharingApi: SharingBackend = {
  code: () => api(`${BASE}/code`),
  rotateCode: () => post(`/code/rotate`),
  partnership: () => api(`${BASE}/partnership`),
  leave: () => api(`${BASE}/partnership`, { method: "DELETE" }),
  inbox: () => api(`${BASE}/inbox`),
  invite: (code) => post(`/invitations`, { code }),
  acceptInvitation: (id) => post(`/invitations/${id}/accept`),
  declineInvitation: (id) => post(`/invitations/${id}/decline`),
  cancelInvitation: (id) => post(`/invitations/${id}/cancel`),
  expenses: () => api(`${BASE}/expenses`),
  proposeExpense: (draft) => post(`/expenses`, draft),
  proposeDeletion: (id) => post(`/expenses/${id}/deletion`),
  proposeSplit: (id, myShareBp) => post(`/expenses/${id}/split`, { myShareBp }),
  removeDeclined: (id) => api(`${BASE}/expenses/${id}`, { method: "DELETE" }),
  accept: (id) => post(`/proposals/${id}/accept`),
  decline: (id) => post(`/proposals/${id}/decline`),
  withdraw: (id) => post(`/proposals/${id}/withdraw`),
  balance: () => api(`${BASE}/balance`),
  proposeSettlement: () => post(`/settlements`),
  incomes: () => api(`${BASE}/incomes`),
  splitSuggestion: () => api(`${BASE}/split-suggestion`),
  goals: () => api(`${BASE}/goals`),
  proposeGoal: (name, target) => post(`/goals`, { name, target }),
  proposeCloseGoal: (id) => post(`/goals/${id}/close`),
  contribute: (id, amount, kind, note) => post(`/goals/${id}/contributions`, { amount, kind, note }),
  reverse: (goalId, contributionId) => post(`/goals/${goalId}/contributions/${contributionId}/reverse`),
  contributions: (from, to, goalId) =>
    api(`${BASE}/contributions?from=${from}&to=${to}${goalId ? `&goalId=${goalId}` : ""}`),
}
