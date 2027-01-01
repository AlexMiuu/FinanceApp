import { useState, type ReactNode } from "react"
import { formatLeiWhole, percentOf } from "@/domain"
import type { Invitation, Proposal, SharedExpense, SharedGoal, SharingBackend } from "@/lib/sharingApi"
import type { ISODate } from "@/domain"
import { cn } from "@/lib/utils"
import { useMe } from "@/app/me"
import { shortDate } from "@/app/dates"
import { Card, Stamp } from "@/ui/Card"
import { Button } from "@/ui/Button"
import { Avatar, PendingAvatar } from "@/ui/Avatar"
import { TextField } from "@/ui/Field"
import { useUndoToast } from "@/ui/Toast"
import { ContributionLog } from "./ContributionLog"
import { SharingProvider, useSharing, type SharingData } from "./SharingProvider"
import { ExpenseSheet, GoalMoneySheet, NewGoalSheet, ProposeExpenseSheet } from "./Sheets"
import { GoalBar, PeopleKey, SectionHeading, SmallButton } from "./parts"
import { categoryLabel, leiText, proposalSentence } from "./copy"

const ARITHMETIC_ONLY = "Argali only does the arithmetic. It never moves money between you."

/**
 * Shared: costs and goals with one other person, backed by sharing-service (docs/shared-design.md).
 * Everything that touches both people is a proposal the other accepts or declines; what waits on
 * the reader sits at the top. Money in and out of a goal is each person's own, logged at once.
 */
export function SharedScreen({ backend, today }: { backend: SharingBackend; today: ISODate }) {
  return (
    <SharingProvider backend={backend} today={today}>
      <Shared />
    </SharingProvider>
  )
}

function Shared() {
  const { data, loading, failed, refresh } = useSharing()

  if (loading && !data) {
    return <p className="px-ar-4 pt-ar-7 text-center text-body text-ink-muted">Loading Shared…</p>
  }
  if (!data) {
    return (
      <div className="mx-auto flex max-w-tablet flex-col items-center gap-ar-3 px-ar-4 pt-ar-7 text-center">
        <p className="text-body-strong text-ink">Shared did not load.</p>
        <p className="text-note text-ink-muted">{failed ? "The server did not answer." : ""} Your data is safe.</p>
        <Button onClick={() => void refresh()}>Try again</Button>
      </div>
    )
  }
  if (data.partnership.status !== "ACTIVE") return <NotSharing data={data} />
  return <Sharing data={data} />
}

/* ── Not sharing yet: your code, their code, invitations ─────────────────── */

function NotSharing({ data }: { data: SharingData }) {
  const { backend, run } = useSharing()
  const me = useMe()
  const toast = useUndoToast()
  const [code, setCode] = useState("")
  const waiting = data.partnership.sentInvitations
  const incoming = data.inbox.invitations

  async function copy() {
    if (!data.code) return
    try {
      await navigator.clipboard.writeText(data.code)
      toast("Code copied. Send it to them.")
    } catch {
      toast(`Your code is ${data.code}`)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-tablet flex-col items-center gap-ar-4 px-ar-4 pt-ar-6 text-center">
      <div className="flex items-center -space-x-ar-3">
        <Avatar name={me.name} size={60} />
        <PendingAvatar glyph={waiting.length ? "?" : "+"} />
      </div>

      {incoming.map((inv) => (
        <IncomingInvitation key={inv.id} invitation={inv} />
      ))}

      {waiting.length > 0 ? (
        <>
          <h2 className="max-w-[14em] text-empty-heading text-ink">Waiting for {waiting[0].to.name} to answer</h2>
          <p className="max-w-[34ch] text-body-strong font-normal text-ink-muted">
            They see your invitation in Argali. Once they accept, you can share expenses and goals.
          </p>
          {waiting.map((inv) => (
            <Button
              key={inv.id}
              variant="secondary"
              full
              onClick={() => void run(() => backend.cancelInvitation(inv.id), "Invitation cancelled")}
            >
              Cancel the invitation to {inv.to.name}
            </Button>
          ))}
        </>
      ) : (
        <>
          <h2 className="max-w-[14em] text-empty-heading text-ink">Share costs with someone</h2>
          <p className="max-w-[34ch] text-body-strong font-normal text-ink-muted">
            Split expenses at any percentage you agree on, save for goals together, and see who owes whom.
          </p>
          <form
            className="flex w-full flex-col gap-ar-2 text-left"
            onSubmit={(e) => {
              e.preventDefault()
              if (!code.trim()) return
              void run(() => backend.invite(code.trim()), "Invitation sent").then((ok) => ok && setCode(""))
            }}
          >
            <TextField
              label="Their invite code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="XXXXX-XXXXX"
              value={code}
              onChange={(e) => setCode(e.target.value.slice(0, 16))}
            />
            <Button full type="submit" inactive={!code.trim()}>
              {code.trim() ? "Send invitation" : "Enter their code"}
            </Button>
          </form>
        </>
      )}

      {data.code && (
        <Card className="w-full text-left">
          <SectionHeading id="my-code-title">Your code</SectionHeading>
          <p className="mt-ar-2 font-display text-amount-card tracking-[0.08em] text-ink" aria-describedby="my-code-title">
            {data.code}
          </p>
          <p className="mt-ar-1 text-note text-ink-muted">Give it to the person you want to share with. They enter it in Shared.</p>
          <div className="mt-ar-3 flex flex-wrap gap-ar-2">
            <SmallButton tone="primary" onClick={() => void copy()}>
              Copy code
            </SmallButton>
            <SmallButton onClick={() => void run(() => backend.rotateCode(), "New code made. The old one no longer works.")}>
              Make a new code
            </SmallButton>
          </div>
        </Card>
      )}
      <p className="max-w-[40ch] text-note text-ink-muted">
        You each keep your own daily limit. Your partner sees your monthly income, your shared expenses and shared goals, nothing else.
      </p>
    </div>
  )
}

function IncomingInvitation({ invitation }: { invitation: Invitation }) {
  const { backend, run } = useSharing()
  return (
    <Card className="w-full text-left">
      <p className="text-body-strong text-ink">{invitation.from.name} wants to share costs with you.</p>
      <p className="mt-ar-1 text-note text-ink-muted">
        You would see each other&rsquo;s monthly income, shared expenses and shared goals. Nothing else.
      </p>
      <div className="mt-ar-3 flex flex-wrap gap-ar-2">
        <SmallButton tone="primary" onClick={() => void run(() => backend.acceptInvitation(invitation.id), `You now share with ${invitation.from.name}`)}>
          Accept
        </SmallButton>
        <SmallButton onClick={() => void run(() => backend.declineInvitation(invitation.id), "Invitation declined")}>Decline</SmallButton>
      </div>
    </Card>
  )
}

/* ── Sharing ─────────────────────────────────────────────────────────────── */

function Sharing({ data }: { data: SharingData }) {
  const partner = data.partnership.partner?.name ?? "Your partner"
  const [adding, setAdding] = useState(false)
  const [openExpense, setOpenExpense] = useState<SharedExpense | null>(null)
  const [newGoal, setNewGoal] = useState(false)
  const [moneyFor, setMoneyFor] = useState<SharedGoal | null>(null)

  return (
    <div className="flex flex-col gap-ar-3 desktop:grid desktop:grid-cols-2 desktop:items-start desktop:gap-ar-6">
      <div className="flex flex-col gap-ar-3 desktop:gap-ar-4">
        <BalanceBlock data={data} partner={partner} />
        <div className="flex flex-col gap-ar-3 px-ar-4 desktop:gap-ar-4 desktop:px-0">
          <Waiting data={data} partner={partner} />
          <Button full onClick={() => setAdding(true)}>
            Add a shared expense
          </Button>
          <Expenses expenses={data.expenses} partner={partner} onOpen={setOpenExpense} />
          <Incomes data={data} partner={partner} />
        </div>
      </div>
      <div className="flex flex-col gap-ar-3 px-ar-4 desktop:gap-ar-4 desktop:px-0">
        <Goals goals={data.goals} partner={partner} onNew={() => setNewGoal(true)} onMoney={setMoneyFor} />
        <ContributionLog goals={data.goals.filter((g) => g.status !== "PROPOSED")} partner={partner} />
        <p className="px-ar-2 text-center text-note text-ink-muted">{ARITHMETIC_ONLY}</p>
        <Leave partner={partner} />
      </div>

      <ProposeExpenseSheet open={adding} onClose={() => setAdding(false)} partner={partner} suggestion={data.suggestion} />
      <ExpenseSheet
        key={openExpense?.id ?? "no-expense"}
        expense={openExpense ? (data.expenses.find((e) => e.id === openExpense.id) ?? null) : null}
        onClose={() => setOpenExpense(null)}
        partner={partner}
        suggestion={data.suggestion}
      />
      <NewGoalSheet open={newGoal} onClose={() => setNewGoal(false)} partner={partner} />
      <GoalMoneySheet
        key={moneyFor?.id ?? "no-goal"}
        goal={moneyFor ? (data.goals.find((g) => g.id === moneyFor.id) ?? null) : null}
        onClose={() => setMoneyFor(null)}
        partner={partner}
      />
    </div>
  )
}

/** Who owes whom. Blue only when the number is in the reader's favour, as before. */
function BalanceBlock({ data, partner }: { data: SharingData; partner: string }) {
  const { backend, run } = useSharing()
  const balance = data.balance
  if (!balance) return null
  const owed = balance.owedToMe
  const even = owed === 0
  const pending = balance.pendingSettlement

  return (
    <section
      aria-labelledby="balance-title"
      className={cn(
        "flex flex-col gap-ar-3 px-ar-5 py-ar-5 desktop:rounded-card",
        even ? "text-ink" : owed > 0 ? "bg-block-ok text-on-block" : "bg-card text-ink"
      )}
    >
      <div className="flex items-center justify-between gap-ar-4">
        <div>
          <h2 id="balance-title" className="text-body-strong">
            {even ? "Nobody owes anything" : owed > 0 ? `${partner} owes you` : `You owe ${partner}`}
          </h2>
          <p className="font-display text-amount-owes tabular-nums">
            {formatLeiWhole(owed)}
            <span className="ml-ar-2 text-[0.42em]">lei</span>
          </p>
          <p className="text-note">
            {balance.openExpenses === 0
              ? "Nothing open. Settled expenses are final."
              : `Over ${balance.openExpenses} agreed ${balance.openExpenses === 1 ? "expense" : "expenses"} not yet settled`}
          </p>
        </div>
        {even && <Stamp>All even</Stamp>}
      </div>
      {pending ? (
        <p className="text-note">
          {pending.mine ? `Waiting for ${partner} to settle up.` : `${partner} asked to settle up. Answer it below.`}
        </p>
      ) : (
        balance.openExpenses > 0 && (
          <Button
            variant="secondary"
            full
            className={cn(owed > 0 && "border-on-block text-on-block hover:bg-block-scrim focus-visible:outline-on-block")}
            onClick={() => void run(() => backend.proposeSettlement(), `Asked ${partner} to settle up`)}
          >
            Settle up
          </Button>
        )
      )}
    </section>
  )
}

/** Questions: what waits on the reader first (with Accept and Decline), then what waits on the partner. */
function Waiting({ data, partner }: { data: SharingData; partner: string }) {
  const { backend, run } = useSharing()
  const { awaitingMe, awaitingPartner } = data.inbox
  if (awaitingMe.length === 0 && awaitingPartner.length === 0) return null

  const row = (p: Proposal, actions: ReactNode) => (
    <li key={p.id} className="flex flex-col gap-ar-2 py-ar-2">
      <p className="text-body text-ink">{proposalSentence(p, partner)}</p>
      <div className="flex flex-wrap gap-ar-2">{actions}</div>
    </li>
  )

  return (
    <Card aria-labelledby="waiting-title">
      {awaitingMe.length > 0 && (
        <>
          <SectionHeading id="waiting-title" right={<Stamp>{awaitingMe.length} for you</Stamp>}>
            Waiting for you
          </SectionHeading>
          <ul className="mt-ar-1 flex flex-col">
            {awaitingMe.map((p) =>
              row(
                p,
                <>
                  <SmallButton tone="primary" onClick={() => void run(() => backend.accept(p.id), "Accepted")}>
                    Accept
                  </SmallButton>
                  <SmallButton onClick={() => void run(() => backend.decline(p.id), "Declined")}>Decline</SmallButton>
                </>
              )
            )}
          </ul>
        </>
      )}
      {awaitingPartner.length > 0 && (
        <>
          <h2 id={awaitingMe.length ? undefined : "waiting-title"} className={cn("text-heading text-ink", awaitingMe.length > 0 && "mt-ar-3")}>
            Waiting for {partner}
          </h2>
          <ul className="mt-ar-1 flex flex-col">
            {awaitingPartner.map((p) =>
              row(
                p,
                <SmallButton label={`Withdraw: ${proposalSentence(p, partner)}`} onClick={() => void run(() => backend.withdraw(p.id), "Withdrawn")}>
                  Withdraw
                </SmallButton>
              )
            )}
          </ul>
        </>
      )}
    </Card>
  )
}

function Expenses({
  expenses,
  partner,
  onOpen,
}: {
  expenses: SharedExpense[]
  partner: string
  onOpen: (e: SharedExpense) => void
}) {
  const me = useMe()
  if (expenses.length === 0) {
    return (
      <Card>
        <SectionHeading id="shared-list-title">Shared expenses</SectionHeading>
        <p className="mt-ar-2 text-note text-ink-muted">
          Nothing shared yet. Add one and {partner} accepts or declines it. You agree on the split each time.
        </p>
      </Card>
    )
  }
  return (
    <Card aria-labelledby="shared-list-title">
      <SectionHeading id="shared-list-title">Shared expenses</SectionHeading>
      <ul className="mt-ar-2 flex flex-col gap-[6px]">
        {expenses.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => onOpen(e)}
              className="flex min-h-row w-full items-center gap-ar-3 rounded-control py-ar-1 text-left hover:bg-tint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <Avatar name={e.paidByMe ? me.name : partner} size={40} variant={e.paidByMe ? "filled" : "outline"} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body-strong text-ink">{e.note || categoryLabel(e.category)}</span>
                <span className="block text-note text-ink-muted">
                  {e.paidByMe ? "You paid" : `${partner} paid`}, {shortDate(e.occurredOn)} · {statusLine(e, partner)}
                </span>
              </span>
              <span className="flex-none text-right">
                <span className="block font-display text-amount-row tabular-nums text-ink">{formatLeiWhole(e.amount)}</span>
                {e.myCharge > 0 && <span className="block text-caption text-ink-muted">yours {leiText(e.myCharge)}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function statusLine(e: SharedExpense, partner: string): string {
  if (e.pendingProposal) {
    const waitingOnMe = !e.pendingProposal.mine
    const what =
      e.pendingProposal.kind === "DELETE_EXPENSE" ? "removal asked" : e.pendingProposal.kind === "CHANGE_SPLIT" ? "new split asked" : "waiting"
    return `${what}, ${waitingOnMe ? "your answer" : `${partner}'s answer`}`
  }
  if (e.status === "DECLINED") return "declined, counts as the payer's"
  const mine = e.shares.find((s) => (s.userId === e.paidBy.userId) === e.paidByMe)
  const split = mine ? `you ${percentOf(mine.shareBp)}%` : ""
  return e.settled ? `${split}, settled` : split
}

function Goals({
  goals,
  partner,
  onNew,
  onMoney,
}: {
  goals: SharedGoal[]
  partner: string
  onNew: () => void
  onMoney: (goal: SharedGoal) => void
}) {
  const { backend, run } = useSharing()
  const open = goals.filter((g) => g.status !== "CLOSED")
  const closed = goals.filter((g) => g.status === "CLOSED")
  return (
    <Card aria-labelledby="shared-goals-title">
      <SectionHeading id="shared-goals-title">Shared goals</SectionHeading>
      {goals.length === 0 && (
        <p className="mt-ar-2 text-note text-ink-muted">Save for something together. Each of you puts in what you choose, and every amount is logged.</p>
      )}
      <ul className="mt-ar-2 flex flex-col gap-ar-4">
        {[...open, ...closed].map((g) => (
          <li key={g.id} className="flex flex-col gap-ar-2">
            <div className="flex items-baseline justify-between gap-ar-3">
              <h3 className="text-body-strong text-ink">{g.name}</h3>
              <p className="flex-none text-note text-ink-muted tabular-nums">
                {formatLeiWhole(g.saved)} of {formatLeiWhole(g.target)} lei
              </p>
            </div>
            {g.status === "PROPOSED" ? (
              <p className="text-note text-ink-muted">
                {g.createdByMe ? `Waiting for ${partner} to agree.` : "Waiting for your answer, above."}
              </p>
            ) : (
              <>
                <GoalBar
                  target={g.target}
                  mine={g.mine}
                  partners={g.partners}
                  label={`${g.name}: ${formatLeiWhole(g.saved)} of ${formatLeiWhole(g.target)} lei. You put in ${formatLeiWhole(g.mine)}, ${partner} ${formatLeiWhole(g.partners)}.`}
                />
                <p className="text-note text-ink-muted">
                  You {leiText(g.mine)} · {partner} {leiText(g.partners)}
                  {g.status === "CLOSED" && g.closedAt ? ` · closed ${shortDate(g.closedAt.slice(0, 10))}` : ""}
                </p>
                {g.status === "ACTIVE" && (
                  <div className="flex flex-wrap gap-ar-2">
                    <SmallButton tone="primary" label={`Put in or take out: ${g.name}`} onClick={() => onMoney(g)}>
                      Put in or take out
                    </SmallButton>
                    {!g.pendingProposal && (
                      <SmallButton label={`Close goal: ${g.name}`} onClick={() => void run(() => backend.proposeCloseGoal(g.id), `Asked ${partner} to close ${g.name}`)}>
                        Close goal
                      </SmallButton>
                    )}
                  </div>
                )}
                {g.status === "ACTIVE" && g.pendingProposal && (
                  <p className="text-note text-ink-muted">
                    Closing it is waiting for {g.pendingProposal.mine ? `${partner}'s` : "your"} answer.
                  </p>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      {goals.some((g) => g.status !== "PROPOSED") && <PeopleKey partner={partner} className="mt-ar-3" />}
      <Button variant="secondary" full className="mt-ar-3" onClick={onNew}>
        Save for something together
      </Button>
    </Card>
  )
}

/** D6: the two monthly incomes, and the fair split they suggest (D7). */
function Incomes({ data, partner }: { data: SharingData; partner: string }) {
  const incomes = data.incomes
  if (!incomes) return null
  const mine = incomes.mine.monthlyIncome
  const theirs = incomes.partnerIncome.monthlyIncome
  const suggestion = data.suggestion
  return (
    <Card aria-labelledby="incomes-title">
      <SectionHeading id="incomes-title">Monthly income</SectionHeading>
      <dl className="mt-ar-2 grid grid-cols-2 gap-ar-3">
        <div>
          <dt className="text-caption text-ink-muted">You</dt>
          <dd className="font-display text-amount-row tabular-nums text-ink">{mine === null ? "Not added" : leiText(mine)}</dd>
        </div>
        <div>
          <dt className="text-caption text-ink-muted">{partner}</dt>
          <dd className="font-display text-amount-row tabular-nums text-ink">{theirs === null ? "Not added" : leiText(theirs)}</dd>
        </div>
      </dl>
      <p className="mt-ar-2 text-note text-ink-muted">
        {suggestion?.basis === "INCOME"
          ? `A fair split by income: you ${percentOf(suggestion.myShareBp)}%, ${partner} ${percentOf(suggestion.partnerShareBp)}%. It is offered when you add an expense, never applied by itself.`
          : "Once you both have an income in Argali, a fair split by income is offered when you add an expense."}
      </p>
    </Card>
  )
}

/**
 * Leaving deletes everything the two shared, for both, and cannot be undone, so it asks once, in the
 * same form as Profile's "Delete my data" (handoff rule 6's one exception, extended here for the
 * same reason).
 */
function Leave({ partner }: { partner: string }) {
  const { backend, run } = useSharing()
  const [asking, setAsking] = useState(false)
  if (!asking) {
    return (
      <Button variant="ghost" full onClick={() => setAsking(true)}>
        Stop sharing with {partner}
      </Button>
    )
  }
  return (
    <div role="group" aria-labelledby="leave-question" className="rounded-card border-2 border-edge p-ar-4">
      <p id="leave-question" className="text-body-strong text-ink">
        Stop sharing with {partner}? Everything you shared is deleted, for both of you: shared expenses, goals and the
        contribution log. This cannot be undone.
      </p>
      <div className="mt-ar-3 flex flex-col gap-ar-2">
        <Button variant="secondary" full onClick={() => setAsking(false)}>
          Keep sharing
        </Button>
        <Button variant="secondary" full onClick={() => void run(() => backend.leave(), "You no longer share. Everything shared is deleted.")}>
          Yes, stop sharing and delete it all
        </Button>
      </div>
    </div>
  )
}
