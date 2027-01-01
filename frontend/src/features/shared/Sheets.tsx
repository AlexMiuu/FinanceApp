import { useId, useState, type ReactNode } from "react"
import {
  CATEGORY_KEYS,
  CATEGORY_LABEL,
  parseAmount,
  percentOf,
  previewSplit,
  stepShare,
  type Bani,
  type CategoryKey,
  type ISODate,
} from "@/domain"
import type { SharedExpense, SharedGoal, SplitSuggestion } from "@/lib/sharingApi"
import { Sheet } from "@/ui/Sheet"
import { Button, IconButton } from "@/ui/Button"
import { Chip, Choices, Segment } from "@/ui/Chip"
import { TextField, Overline } from "@/ui/Field"
import { CloseIcon, MinusIcon, PlusIcon } from "@/ui/icons"
import { useUndoToast } from "@/ui/Toast"
import { shortDate } from "@/app/dates"
import { useSharing } from "./SharingProvider"
import { categoryLabel, leiText } from "./copy"

/** Bottom sheet with a title and a close button; every Shared sheet uses it. */
function SheetFrame({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const titleId = useId()
  return (
    <Sheet open={open} onClose={onClose} labelledBy={titleId} variant="bottom">
      <div className="flex max-h-[92dvh] flex-col overflow-y-auto px-ar-4 pb-ar-6 pt-ar-4">
        <div className="flex items-center justify-between gap-ar-3">
          <h2 id={titleId} className="text-heading text-ink">
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>
        <div className="mt-ar-3 flex flex-col gap-ar-4">{children}</div>
      </div>
    </Sheet>
  )
}

/** Amounts are typed the way Add types them: lei, a comma for bani, at most two decimals. */
const cleanAmount = (typed: string) =>
  typed
    .replace(".", ",")
    .replace(/[^\d,]/g, "")
    .replace(/,(?=.*,)/g, "")
    .replace(/(,\d{2})\d+$/, "$1")
    .slice(0, 9)

/**
 * The split control: the reader's part in 5 % steps, what it means in lei for both, and the fair
 * suggestion from the two incomes as a chip to take or leave (D7: offered, never applied by itself).
 */
function SplitControl({
  amount,
  iPaid,
  myShareBp,
  onChange,
  suggestion,
  partner,
}: {
  amount: Bani
  iPaid: boolean
  myShareBp: number
  onChange: (bp: number) => void
  suggestion: SplitSuggestion | null
  partner: string
}) {
  const preview = previewSplit(amount, myShareBp, iPaid)
  const suggested = suggestion?.basis === "INCOME" ? suggestion.myShareBp : null
  return (
    <div className="flex flex-col gap-ar-2">
      <Overline>Your part</Overline>
      <div className="flex items-center gap-ar-3">
        <IconButton label="5 per cent less for you" onClick={() => onChange(stepShare(myShareBp, -1))}>
          <MinusIcon />
        </IconButton>
        <p className="min-w-0 flex-1 text-center font-display text-amount-page tabular-nums text-ink" aria-live="polite">
          {percentOf(myShareBp)}
          <span className="ml-ar-1 text-unit text-ink-muted">%</span>
        </p>
        <IconButton label="5 per cent more for you" onClick={() => onChange(stepShare(myShareBp, 1))}>
          <PlusIcon />
        </IconButton>
      </div>
      {amount > 0 && (
        <p className="text-center text-note text-ink-muted">
          You {leiText(preview.mine)} · {partner} {leiText(preview.partner)}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-ar-2">
        {suggested !== null && (
          <Chip suggestion pressed={myShareBp === suggested} onClick={() => onChange(suggested)}>
            Fair by income: you {percentOf(suggested)}%
          </Chip>
        )}
        <Chip pressed={myShareBp === 5000} onClick={() => onChange(5000)}>
          Half each
        </Chip>
      </div>
      {suggestion?.basis === "EQUAL" && (
        <p className="text-caption text-ink-muted">A fair split by income appears once you both have an income in Argali.</p>
      )}
    </div>
  )
}

export function ProposeExpenseSheet({
  open,
  onClose,
  partner,
  suggestion,
}: {
  open: boolean
  onClose: () => void
  partner: string
  suggestion: SplitSuggestion | null
}) {
  const { backend, today, run } = useSharing()
  const toast = useUndoToast()
  const [typed, setTyped] = useState("")
  const [note, setNote] = useState("")
  const [category, setCategory] = useState<CategoryKey>("food")
  const [date, setDate] = useState<ISODate>(today)
  const [paidBy, setPaidBy] = useState<"me" | "partner">("me")
  const [myShareBp, setMyShareBp] = useState(5000)
  const [busy, setBusy] = useState(false)
  const amount = parseAmount(typed)

  function reset() {
    setTyped("")
    setNote("")
    setCategory("food")
    setDate(today)
    setPaidBy("me")
    setMyShareBp(5000)
  }

  async function send() {
    if (amount <= 0 || busy) return
    setBusy(true)
    let created: SharedExpense | null = null
    const ok = await run(async () => {
      created = await backend.proposeExpense({
        amount,
        category,
        note: note.trim() || null,
        occurredOn: date,
        paidBy,
        myShareBp,
      })
    })
    setBusy(false)
    if (!ok) return
    const proposalId = (created as SharedExpense | null)?.pendingProposal?.id
    toast(
      `Sent to ${partner}. It counts once they agree.`,
      proposalId ? () => void run(() => backend.withdraw(proposalId)) : undefined,
      "Withdrawn"
    )
    reset()
    onClose()
  }

  return (
    <SheetFrame open={open} onClose={onClose} title="Add a shared expense">
      <form
        className="flex flex-col gap-ar-4"
        onSubmit={(e) => {
          e.preventDefault()
          void send()
        }}
      >
        <TextField label="Amount, in lei" inputMode="decimal" autoFocus value={typed} onChange={(e) => setTyped(cleanAmount(e.target.value))} />
        <TextField label="What was it" hint="optional" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="flex flex-col gap-ar-2">
          <Overline>Category</Overline>
          <Choices
            label="Category"
            value={category}
            onChange={setCategory}
            options={CATEGORY_KEYS.map((k) => ({ value: k, label: CATEGORY_LABEL[k] }))}
          />
        </div>
        <TextField label="Day" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} />
        <div className="flex flex-col gap-ar-2">
          <Overline>Who paid</Overline>
          <Segment
            label="Who paid"
            value={paidBy}
            onChange={setPaidBy}
            options={[
              { value: "me", label: "You" },
              { value: "partner", label: partner },
            ]}
          />
        </div>
        <SplitControl
          amount={amount}
          iPaid={paidBy === "me"}
          myShareBp={myShareBp}
          onChange={setMyShareBp}
          suggestion={suggestion}
          partner={partner}
        />
        <Button full type="submit" inactive={amount <= 0 || busy}>
          {amount <= 0 ? "Enter an amount" : `Send ${leiText(amount)} to ${partner}`}
        </Button>
        <p className="text-center text-caption text-ink-muted">
          {partner} accepts or declines it. {paidBy === "me" ? "Until then it counts in full against your day." : "Until then it counts against nobody's day."}
        </p>
      </form>
    </SheetFrame>
  )
}

/** One shared expense: its split and what can be asked about it. Keyed by expense id by its parent. */
export function ExpenseSheet({
  expense,
  onClose,
  partner,
  suggestion,
}: {
  expense: SharedExpense | null
  onClose: () => void
  partner: string
  suggestion: SplitSuggestion | null
}) {
  const { backend, run } = useSharing()
  // The caller's own share: the payer's if they paid, the other one's if not.
  const myShareNow = expense
    ? (expense.shares.find((s) => (s.userId === expense.paidBy.userId) === expense.paidByMe)?.shareBp ?? 5000)
    : 5000
  const [changing, setChanging] = useState(false)
  const [myShareBp, setMyShareBp] = useState(myShareNow)

  if (!expense) return <SheetFrame open={false} onClose={onClose} title="">{null}</SheetFrame>

  const pending = expense.pendingProposal
  const changeable = expense.status === "ACTIVE" && !expense.settled && !pending
  const close = () => {
    setChanging(false)
    onClose()
  }

  return (
    <SheetFrame open onClose={close} title={expense.note || categoryLabel(expense.category)}>
      <dl className="grid grid-cols-2 gap-ar-3">
        <div>
          <dt className="text-caption text-ink-muted">Amount</dt>
          <dd className="font-display text-amount-row tabular-nums text-ink">{leiText(expense.amount)}</dd>
        </div>
        <div>
          <dt className="text-caption text-ink-muted">Paid by</dt>
          <dd className="text-body-strong text-ink">{expense.paidByMe ? "You" : partner}</dd>
        </div>
        <div>
          <dt className="text-caption text-ink-muted">Day</dt>
          <dd className="text-body text-ink">{shortDate(expense.occurredOn)}</dd>
        </div>
        <div>
          <dt className="text-caption text-ink-muted">Counts against your day</dt>
          <dd className="text-body text-ink">{leiText(expense.myCharge)}</dd>
        </div>
      </dl>

      {expense.shares.length > 0 && (
        <p className="text-body text-ink">
          Split: you {percentOf(myShareNow)}%, {partner} {100 - percentOf(myShareNow)}%.
          {expense.settled && " Settled."}
        </p>
      )}

      {pending && (
        <div className="flex flex-col gap-ar-2 rounded-control bg-tint p-ar-3">
          <p className="text-body text-ink">{pending.mine ? `Waiting for ${partner} to answer.` : "Waiting for your answer, in the list above."}</p>
          {pending.mine && (
            <Button variant="secondary" full onClick={() => void run(() => backend.withdraw(pending.id), "Withdrawn").then(close)}>
              Withdraw the proposal
            </Button>
          )}
        </div>
      )}

      {changeable && !changing && (
        <div className="flex flex-col gap-ar-2">
          <Button variant="secondary" full onClick={() => setChanging(true)}>
            Propose a different split
          </Button>
          <Button variant="secondary" full onClick={() => void run(() => backend.proposeDeletion(expense.id), `Asked ${partner} to remove it`).then(close)}>
            Ask to remove it
          </Button>
        </div>
      )}

      {changeable && changing && (
        <form
          className="flex flex-col gap-ar-3"
          onSubmit={(e) => {
            e.preventDefault()
            void run(() => backend.proposeSplit(expense.id, myShareBp), `Sent the new split to ${partner}`).then(close)
          }}
        >
          <SplitControl
            amount={expense.amount}
            iPaid={expense.paidByMe}
            myShareBp={myShareBp}
            onChange={setMyShareBp}
            suggestion={suggestion}
            partner={partner}
          />
          <Button full type="submit" inactive={myShareBp === myShareNow}>
            {myShareBp === myShareNow ? "Pick a different split" : `Send to ${partner}`}
          </Button>
        </form>
      )}

      {expense.status === "DECLINED" && expense.paidByMe && (
        <div className="flex flex-col gap-ar-2">
          <p className="text-body text-ink">{partner} declined sharing it, so it counts as yours.</p>
          <Button variant="secondary" full onClick={() => void run(() => backend.removeDeclined(expense.id), "Removed").then(close)}>
            Remove it
          </Button>
        </div>
      )}
      {expense.settled && <p className="text-note text-ink-muted">Settled expenses cannot change.</p>}
    </SheetFrame>
  )
}

export function NewGoalSheet({ open, onClose, partner }: { open: boolean; onClose: () => void; partner: string }) {
  const { backend, run } = useSharing()
  const [name, setName] = useState("")
  const [typed, setTyped] = useState("")
  const target = parseAmount(typed)
  const trimmed = name.trim()
  const ready = trimmed.length > 0 && target > 0

  return (
    <SheetFrame open={open} onClose={onClose} title="Save for something together">
      <form
        className="flex flex-col gap-ar-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!ready) return
          void run(() => backend.proposeGoal(trimmed, target), `Sent to ${partner}`).then((ok) => {
            if (!ok) return
            setName("")
            setTyped("")
            onClose()
          })
        }}
      >
        <TextField label="What for" maxLength={60} autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Total, in lei" inputMode="decimal" value={typed} onChange={(e) => setTyped(cleanAmount(e.target.value))} />
        <Button full type="submit" inactive={!ready}>
          {!trimmed ? "Give it a name" : target <= 0 ? "Enter the total" : `Send ${trimmed} to ${partner}`}
        </Button>
        <p className="text-center text-caption text-ink-muted">It opens once {partner} agrees. Then you each put in what you choose.</p>
      </form>
    </SheetFrame>
  )
}

/** Money into a goal, or back out of it: the reader's own, so it is logged at once. */
export function GoalMoneySheet({ goal, onClose, partner }: { goal: SharedGoal | null; onClose: () => void; partner: string }) {
  const { backend, run } = useSharing()
  const [direction, setDirection] = useState<"DEPOSIT" | "WITHDRAWAL">("DEPOSIT")
  const [typed, setTyped] = useState("")
  const [note, setNote] = useState("")
  const amount = parseAmount(typed)

  if (!goal) return <SheetFrame open={false} onClose={onClose} title="">{null}</SheetFrame>
  const tooMuch = direction === "WITHDRAWAL" && amount > goal.mine
  const close = () => {
    setTyped("")
    setNote("")
    setDirection("DEPOSIT")
    onClose()
  }

  return (
    <SheetFrame open onClose={close} title={goal.name}>
      <form
        className="flex flex-col gap-ar-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (amount <= 0 || tooMuch) return
          const done = direction === "DEPOSIT" ? `Put ${leiText(amount)} into ${goal.name}` : `Took ${leiText(amount)} out of ${goal.name}`
          void run(() => backend.contribute(goal.id, amount, direction, note.trim() || null), done).then((ok) => ok && close())
        }}
      >
        <Segment
          label="Money in or out"
          value={direction}
          onChange={setDirection}
          options={[
            { value: "DEPOSIT", label: "Put in" },
            { value: "WITHDRAWAL", label: "Take out" },
          ]}
        />
        <TextField
          label="Amount, in lei"
          inputMode="decimal"
          autoFocus
          value={typed}
          error={tooMuch ? `You can take out at most what you put in: ${leiText(goal.mine)}.` : undefined}
          onChange={(e) => setTyped(cleanAmount(e.target.value))}
        />
        <TextField label="Note" hint="optional" maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} />
        <Button full type="submit" inactive={amount <= 0 || tooMuch}>
          {amount <= 0 ? "Enter an amount" : direction === "DEPOSIT" ? `Put in ${leiText(amount)}` : `Take out ${leiText(amount)}`}
        </Button>
        <p className="text-center text-caption text-ink-muted">
          {partner} sees it in the log. You can reverse it later; nothing is erased.
        </p>
      </form>
    </SheetFrame>
  )
}
