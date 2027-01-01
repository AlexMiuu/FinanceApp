import { CATEGORY_LABEL, formatLei, percentOf, type Bani, type CategoryKey } from "@/domain"
import type { Proposal } from "@/lib/sharingApi"

/** The Shared screen's words, built from server data. Plain functions, no components. */

/** "45 lei", "45,01 lei": shared amounts can carry bani, so they are never rounded away here. */
export const leiText = (b: Bani) => `${formatLei(b)} lei`

export const categoryLabel = (key: string) => CATEGORY_LABEL[key as CategoryKey] ?? "Other"

/** An expense as one line: "45 lei · Groceries". */
export const expenseLine = (amount: Bani, note: string | null) => (note ? `${leiText(amount)} · ${note}` : leiText(amount))

/**
 * What a proposal asks, in one sentence, from the reader's side. The person being asked is always
 * the one who did not propose: the reader when it is not theirs, the partner when it is.
 */
export function proposalSentence(p: Proposal, partner: string): string {
  const proposer = p.mine ? "You" : p.proposedBy.name || partner
  const what = p.expense ? expenseLine(p.expense.amount, p.expense.note) : ""
  const askedBp = p.payload.sharesBp
    ? Object.entries(p.payload.sharesBp).find(([userId]) => userId !== p.proposedBy.userId)?.[1]
    : undefined
  const asked = askedBp === undefined ? 50 : percentOf(askedBp)
  switch (p.kind) {
    case "CREATE_EXPENSE":
      return p.mine ? `You added ${what}. ${partner}'s part: ${asked}%.` : `${proposer} added ${what}. Your part: ${asked}%.`
    case "DELETE_EXPENSE":
      return p.mine ? `You asked to remove ${what}.` : `${proposer} asks to remove ${what}.`
    case "CHANGE_SPLIT":
      return p.mine
        ? `You proposed a new split for ${what}: ${partner}'s part ${asked}%.`
        : `${proposer} proposes a new split for ${what}. Your part would be ${asked}%.`
    case "SETTLE": {
      const amount = p.payload.amount ?? 0
      if (amount === 0) return p.mine ? "You asked to mark everything settled." : `${proposer} asks to mark everything settled.`
      const proposerPays = p.payload.fromUser === p.proposedBy.userId
      const readerPays = p.mine ? proposerPays : !proposerPays
      return `${p.mine ? "You asked" : `${proposer} asks`} to settle up: ${readerPays ? "you pay" : "you get"} ${leiText(amount)}.`
    }
    case "CREATE_GOAL":
      return `${p.mine ? "You proposed" : `${proposer} proposes`} saving for ${p.goal?.name ?? "a goal"} together, ${leiText(p.goal?.target ?? 0)}.`
    case "CLOSE_GOAL":
      return `${p.mine ? "You asked" : `${proposer} asks`} to close ${p.goal?.name ?? "a goal"}. Its log stays.`
  }
}
