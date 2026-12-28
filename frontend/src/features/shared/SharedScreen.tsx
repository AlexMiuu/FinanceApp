import { formatLeiWhole, type Expense, type Settlement } from "@/domain"
import { cn } from "@/lib/utils"
import { useStore } from "@/app/store"
import { useDerived } from "@/app/selectors"
import { useMe } from "@/app/me"
import { useUndoToast } from "@/ui/Toast"
import { Card } from "@/ui/Card"
import { Button } from "@/ui/Button"
import { Avatar, PendingAvatar } from "@/ui/Avatar"
import { shortDate } from "@/app/dates"

const ARITHMETIC_ONLY = "Argali only does the arithmetic. It never moves money between you."

/**
 * Shared: costs split with one other person.
 *
 * Argali only does the arithmetic — it never moves money — so the page's job is
 * to be clear about who paid what and say the subtraction out loud in a sentence.
 * Each shared cost counts half toward each person's limit; the whole amount
 * leaves the account of whoever paid.
 */
export function SharedScreen({ onAddShared }: { onAddShared: () => void }) {
  const { data, actions } = useStore()
  const d = useDerived()
  const me = useMe()
  const toast = useUndoToast()
  const partner = data.partnerName

  if (data.sharing === "nobody") {
    return (
      <EmptyState
        me={me.name}
        them={<PendingAvatar glyph="+" />}
        heading="Share costs with someone"
        body="Split rent, groceries and bills. You each keep your own daily limit. A shared cost counts half toward each of you."
        fineprint="They get a link. You share totals only, never what you bought."
      >
        <Button
          full
          onClick={() => {
            const undo = actions.invitePartner()
            toast("Invite link copied. Send it to them.", undo, "Invite cancelled")
          }}
        >
          Invite someone
        </Button>
      </EmptyState>
    )
  }

  if (data.sharing === "invited") {
    return (
      <EmptyState
        me={me.name}
        them={<PendingAvatar glyph="?" />}
        heading="Waiting for them to join"
        body="Once they open the link, you can split expenses and see who owes whom."
      >
        <Button full onClick={() => toast("Link copied again.")}>
          Send the link again
        </Button>
        <Button
          variant="secondary"
          full
          onClick={() => {
            const undo = actions.cancelInvite()
            toast("Invite cancelled", undo, "Invite restored")
          }}
        >
          Cancel invite
        </Button>
      </EmptyState>
    )
  }

  if (data.shared.length === 0) {
    return (
      <EmptyState
        me={me.name}
        them={<Avatar name={partner} size={60} variant="outline" />}
        heading="Nothing shared yet"
        body={`Split an expense with ${partner} and it shows up here, with who paid and who owes.`}
        fineprint={ARITHMETIC_ONLY}
      >
        <Button full onClick={onAddShared}>
          Add a shared expense
        </Button>
      </EmptyState>
    )
  }

  const s = d.settlement
  const allEven = s.owes === 0
  const owesYou = s.owes > 0
  const open = data.shared.some((e) => !e.settled)

  return (
    <div className="flex flex-col gap-ar-3 desktop:grid desktop:grid-cols-2 desktop:items-start desktop:gap-ar-6">
      <div className="flex flex-col gap-ar-3 desktop:gap-ar-4">
        {/* Blue only when the number is in your favour. TODO(decision #3): the
            "you owe" layout has not had a design review. */}
        <section
          className={cn(
            "flex items-center justify-between gap-ar-4 px-ar-5 py-ar-5 desktop:rounded-card",
            allEven ? "text-ink" : owesYou ? "bg-block-ok text-on-block" : "bg-card text-ink"
          )}
        >
          <div>
            <h2 className="text-body-strong">
              {allEven ? "Nobody owes anything" : owesYou ? `${partner} owes you` : `You owe ${partner}`}
            </h2>
            <p className="font-display text-amount-owes tabular-nums">
              {formatLeiWhole(s.owes)}
              <span className="ml-ar-2 text-[0.42em]">lei</span>
            </p>
            <p className="text-note">You and {partner}</p>
          </div>
          {allEven && (
            <p className="grid size-[88px] flex-none -rotate-6 place-items-center rounded-pill border-2 border-brass p-ar-2 text-center text-body-strong leading-tight text-brass">
              All even
            </p>
          )}
        </section>

        <div className="flex flex-col gap-ar-3 px-ar-4 desktop:gap-ar-4 desktop:px-0">
          {!allEven && <WhoPaid settlement={s} partner={partner} />}

          <div className="flex flex-col gap-ar-2">
            <Button full onClick={onAddShared}>
              Add a shared expense
            </Button>
            {open && (
              <Button
                variant="secondary"
                full
                onClick={() => {
                  const undo = actions.markAllSettled()
                  toast("Marked as settled", undo, "Settling undone")
                }}
              >
                Mark as settled
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-ar-3 px-ar-4 desktop:px-0">
        <Card aria-labelledby="shared-list-title">
          <h2 id="shared-list-title" className="text-heading text-ink">
            Shared this month <span className="ml-ar-2 text-note font-normal text-ink-muted">split in half</span>
          </h2>
          <ul className="mt-ar-2 flex flex-col gap-[6px]">
            {data.shared.map((e) => (
              <SharedRow key={e.id} expense={e} me={me.name} partner={partner} />
            ))}
          </ul>
        </Card>
        <p className="px-ar-2 text-center text-note text-ink-muted">{ARITHMETIC_ONLY}</p>
      </div>
    </div>
  )
}

function WhoPaid({ settlement: s, partner }: { settlement: Settlement; partner: string }) {
  const myShare = s.total > 0 ? (s.paidByMe / s.total) * 100 : 50
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-ar-3">
        <h2 className="text-heading text-ink">Who paid so far</h2>
        <p className="flex-none text-note text-ink-muted tabular-nums">fair share {formatLeiWhole(s.fairShare)} each</p>
      </div>

      <div className="relative mt-ar-3 h-[34px] overflow-hidden rounded-bar border-2 border-edge bg-tint" aria-hidden="true">
        <div className="h-full bg-ink" style={{ width: `${myShare}%` }} />
        {/* The mark at the fair share: a split down the middle. */}
        <div className="absolute inset-y-0 left-1/2 w-[4px] -translate-x-1/2 border-x border-ink bg-card" />
      </div>
      <dl className="mt-ar-3 flex items-start justify-between gap-ar-4">
        <div>
          <dt className="text-body-strong text-ink">You paid</dt>
          <dd className="text-note text-ink tabular-nums">{formatLeiWhole(s.paidByMe)}</dd>
        </div>
        <div className="text-right">
          <dt className="text-body-strong text-ink">{partner} paid</dt>
          <dd className="text-note text-ink-muted tabular-nums">{formatLeiWhole(s.paidByPartner)}</dd>
        </div>
      </dl>

      <p className="mt-ar-3 text-note text-ink-muted">
        {s.owes > 0
          ? `You paid ${formatLeiWhole(s.owes)} more than your half, so ${partner} owes you ${formatLeiWhole(s.owes)}.`
          : `You paid ${formatLeiWhole(s.owes)} less than your half, so you owe ${partner} ${formatLeiWhole(s.owes)}.`}
      </p>
    </Card>
  )
}

function SharedRow({ expense: e, me, partner }: { expense: Expense; me: string; partner: string }) {
  const mine = (e.paidBy ?? "me") === "me"
  return (
    <li className="flex min-h-row items-center gap-ar-3 py-ar-1">
      <Avatar name={mine ? me : partner} size={40} variant={mine ? "filled" : "outline"} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body-strong text-ink">{e.name}</span>
        <span className="block text-note text-ink-muted">
          {mine ? "You paid" : `${partner} paid`}, {shortDate(e.date)}
          {e.settled && ", settled"}
        </span>
      </span>
      <span className="flex-none font-display text-amount-row text-ink tabular-nums">{formatLeiWhole(e.amount)}</span>
    </li>
  )
}

function EmptyState({
  me,
  them,
  heading,
  body,
  fineprint,
  children,
}: {
  me: string
  them: React.ReactNode
  heading: string
  body: string
  fineprint?: string
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto flex w-full max-w-tablet flex-col items-center gap-ar-4 px-ar-4 pt-ar-7 text-center">
      <div className="flex items-center -space-x-ar-3">
        <Avatar name={me} size={60} />
        {them}
      </div>
      <h2 className="max-w-[14em] text-empty-heading text-ink">{heading}</h2>
      <p className="max-w-[34ch] text-body-strong font-normal text-ink-muted">{body}</p>
      <div className="mt-ar-2 flex w-full flex-col gap-ar-2">{children}</div>
      {fineprint && <p className="max-w-[40ch] text-note text-ink-muted">{fineprint}</p>}
    </div>
  )
}
