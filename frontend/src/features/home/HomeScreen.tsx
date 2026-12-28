import { useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { formatLei, formatLeiWhole, type Bani } from "@/domain"
import { useStore } from "@/app/store"
import { useDerived } from "@/app/selectors"
import { useMe } from "@/app/me"
import { useUndoToast } from "@/ui/Toast"
import { ColourBlock, HeroNumber, StatusPill } from "@/ui/ColourBlock"
import { Amount, CardHead, Card, ProgressBar } from "@/ui/Card"
import { GhostBar } from "@/ui/GhostBar"
import { Button } from "@/ui/Button"
import { Menu, MenuItem } from "@/ui/Menu"
import { Wordmark } from "@/ui/icons"
import { TextField } from "@/ui/Field"
import { monthShort } from "@/app/dates"
import { ROUTES } from "@/lib/route"
import { WeekCard } from "./WeekCard"
import { SharedCard } from "./SharedCard"

/**
 * Home answers one question — how many lei can I still spend today — and shows
 * the habit underneath it. One number, one action; no log of today's expenses
 * (that is Activity) and no quick-add chips.
 */
export function HomeScreen({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { data, actions } = useStore()
  const d = useDerived()
  const me = useMe()
  const toast = useUndoToast()

  const [picked, setPicked] = useState(d.today)
  const [menuOpen, setMenuOpen] = useState(false)
  const [editingBalance, setEditingBalance] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const avatarRef = useRef<HTMLButtonElement>(null)

  // The second view exists only while sharing is active.
  const shared = flipped ? d.shared : null
  const canFlip = d.shared !== null
  const sharingActive = data.sharing === "active"

  const bothToday = shared?.week.days.find((day) => day.state === "today")
  const hero = shared ? shared.hero : d.hero
  const label = shared
    ? hero.over
      ? "Shared over today"
      : "Shared left today"
    : hero.over
      ? "Over your limit today"
      : "Left to spend today"

  const pillText = bothToday
    ? bothToday.over
      ? `${formatLei(bothToday.left)} lei over together`
      : `${formatLei(bothToday.spent)} of ${formatLeiWhole(bothToday.limit)} lei spent`
    : d.hero.over
      ? `${formatLei(d.leftToday)} lei over. Into your ghost balance.`
      : `${formatLei(d.spentToday)} of ${formatLeiWhole(d.limitToday)} lei spent`

  const owesSomething = canFlip && d.settlement.owes > 0

  return (
    <div className="flex flex-col gap-ar-4 desktop:gap-ar-6">
      <div className="flex flex-col gap-ar-4 desktop:grid desktop:grid-cols-12 desktop:items-stretch desktop:gap-ar-6">
        <ColourBlock over={hero.over} striped={shared !== null} className="desktop:col-span-7">
          <header className="flex items-center justify-between desktop:hidden">
            <div className="relative">
              <button
                ref={avatarRef}
                type="button"
                aria-label={`Profile and shared expenses${
                  owesSomething ? `. ${data.partnerName} owes you ${formatLeiWhole(d.settlement.owes)} lei` : ""
                }`}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
                className="relative grid size-target place-items-center rounded-pill bg-block-scrim text-body-strong font-bold text-on-block focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-on-block"
              >
                <span aria-hidden="true">{me.name.trim()[0]?.toUpperCase()}</span>
                {owesSomething && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -top-[2px] -right-[2px] size-[14px] rounded-pill border-2 bg-on-block",
                      hero.over ? "border-block-over" : "border-block-ok"
                    )}
                  />
                )}
              </button>
              <Menu
                open={menuOpen}
                onClose={() => setMenuOpen(false)}
                anchorRef={avatarRef}
                label="Profile and shared expenses"
              >
                <MenuItem onClick={() => onNavigate(ROUTES.shared)}>Shared</MenuItem>
                <MenuItem onClick={() => onNavigate(ROUTES.profile)}>Profile</MenuItem>
              </Menu>
            </div>
            <Wordmark />
          </header>

          <div className="flex flex-col items-center desktop:items-start">
            <h1 className="mt-ar-1 text-label">{label}</h1>
            <HeroNumber
              value={hero.whole}
              flapKey={shared ? "shared" : "you"}
              label={`${hero.whole} lei`}
              className="mt-ar-1"
            />
            <div className="mt-ar-4">
              <StatusPill
                onFlip={canFlip ? () => setFlipped((v) => !v) : undefined}
                flipped={shared !== null}
                leading={shared ? <PairDiscs me={me.name} partner={data.partnerName} /> : undefined}
                label={
                  shared
                    ? `${pillText}. Showing shared. Tap to see only you.`
                    : `${pillText}. Tap to see shared, you and ${data.partnerName} together.`
                }
              >
                {pillText}
              </StatusPill>
            </div>
          </div>
        </ColourBlock>

        <div className="px-ar-4 desktop:col-span-5 desktop:px-0">
          {shared ? (
            <WeekCard
              shared
              partnerName={data.partnerName}
              days={shared.week.days}
              potLeft={shared.week.potLeft}
              daysUnder={shared.week.daysUnder}
              daysElapsed={shared.week.daysElapsed}
              picked={picked}
              onPick={setPicked}
            />
          ) : (
            <WeekCard
              days={d.week.days}
              potLeft={d.week.potLeft}
              equation={d.week.equation}
              daysUnder={d.week.daysUnder}
              daysElapsed={d.week.daysElapsed}
              picked={picked}
              onPick={setPicked}
            />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-ar-3 px-ar-4 desktop:grid desktop:grid-cols-3 desktop:items-start desktop:gap-ar-6 desktop:px-0">
        {!shared && (
          <>
            <Card>
              <CardHead title="In your account" amount={d.account} />
              <p className="mt-ar-2 text-note text-ink-muted">What your bank shows today. This one is real.</p>
              {editingBalance ? (
                <BalanceEditor
                  current={d.account}
                  onCancel={() => setEditingBalance(false)}
                  onSave={(amount) => {
                    const undo = actions.setAccountBalance(amount)
                    setEditingBalance(false)
                    toast(`Balance set to ${formatLeiWhole(amount)} lei`, undo, "Balance change undone")
                  }}
                />
              ) : (
                <Button variant="secondary" className="mt-ar-3" onClick={() => setEditingBalance(true)}>
                  Change
                </Button>
              )}
            </Card>

            <section
              aria-labelledby="ghost-title"
              className="rounded-card border-2 border-dashed border-ghost px-ar-4 pt-[18px] pb-ar-4"
            >
              <div className="flex items-start justify-between gap-ar-3">
                <h2 id="ghost-title" className="text-heading text-ink">
                  Ghost balance
                </h2>
                <span className="flex-none rounded-pill border border-dashed border-ghost px-ar-3 py-[3px] text-caption font-bold text-ghost">
                  Not your money
                </span>
              </div>
              <p className="mt-ar-2 text-note text-ink-muted">
                {d.ghost.lost > 0
                  ? `What you could have had if every day since 1 ${monthShort(d.today)} stayed under ${formatLeiWhole(d.limitToday)}.`
                  : "No day has gone over this month, so the ghost is the same as your account."}
              </p>
              <div className="mt-ar-2 flex items-end justify-between gap-ar-3">
                <Amount value={d.ghostBalance} size="page" />
                {d.ghost.lost > 0 && (
                  <p className="pb-ar-1 text-body-strong font-bold text-ghost tabular-nums">
                    +{formatLeiWhole(d.ghost.lost)} lei
                  </p>
                )}
              </div>
              <div className="mt-ar-3" aria-hidden="true">
                <GhostBar account={d.account} lost={d.ghost.lost} />
              </div>
              {/* One sentence that carries the bar and its legend for a screen reader. */}
              <p className="sr-only">
                In your account {formatLeiWhole(d.account)} lei, real. Ghost balance{" "}
                {formatLeiWhole(d.ghostBalance)} lei: the account plus {formatLeiWhole(d.ghost.lost)} lei that
                slipped away on days over the limit. Not your money.
              </p>
            </section>
          </>
        )}

        <SharedCard onOpen={() => onNavigate(ROUTES.shared)} className={shared ? "desktop:col-span-2" : undefined} />

        {!data.balanceConfirmed && !shared && (
          <section aria-labelledby="first-run-title" className="rounded-card border-2 border-accent bg-card p-ar-4">
            <h2 id="first-run-title" className="text-heading text-ink">
              Start with your bank balance
            </h2>
            <div className="mt-ar-4 grid grid-cols-2 gap-ar-2">
              <Button onClick={actions.confirmBalance} className="px-ar-2">
                Yes, that is right
              </Button>
              <Button
                variant="secondary"
                className="min-h-cta px-ar-2"
                onClick={() => {
                  actions.confirmBalance()
                  setEditingBalance(true)
                }}
              >
                Change it
              </Button>
            </div>
          </section>
        )}

        {/* Desktop's third card is the goal, or Shared while sharing is active (Desktop.md). */}
        {data.targets.length > 0 && <GoalCard className={sharingActive ? "desktop:hidden" : undefined} />}
      </div>
    </div>
  )
}

/** The two overlapping initials on the pill in the shared view. */
function PairDiscs({ me, partner }: { me: string; partner: string }) {
  return (
    <span aria-hidden="true" className="flex flex-none -space-x-[6px]">
      {[me, partner].map((name, i) => (
        <span
          key={i}
          className={
            i === 0
              ? "grid size-[28px] place-items-center rounded-pill bg-on-block text-caption font-bold text-block-ok"
              : "grid size-[28px] place-items-center rounded-pill border-2 border-on-block bg-block-ok text-caption font-bold text-on-block"
          }
        >
          {name.trim()[0]?.toUpperCase()}
        </span>
      ))}
    </span>
  )
}

function BalanceEditor({
  current,
  onSave,
  onCancel,
}: {
  current: Bani
  onSave: (amount: Bani) => void
  onCancel: () => void
}) {
  const [value, setValue] = useState(String(Math.max(0, Math.round(current / 100))))

  return (
    <form
      className="mt-ar-3 flex flex-col gap-ar-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (value !== "") onSave(Number(value) * 100)
      }}
    >
      <TextField
        label="What your bank shows, in lei"
        inputMode="numeric"
        value={value}
        autoFocus
        onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 9))}
      />
      <div className="flex gap-ar-2">
        <Button type="submit">Save</Button>
        <Button variant="secondary" className="min-h-cta" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function GoalCard({ className }: { className?: string }) {
  const { data } = useStore()
  const target = data.targets[0]
  const toGo = Math.max(0, target.total - target.saved)

  return (
    <Card className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-ar-2">
        <h2 className="text-body-strong font-bold text-ink">Saving for: {target.name}</h2>
        <p className="text-note text-ink-muted tabular-nums">
          {formatLeiWhole(target.saved)} of {formatLeiWhole(target.total)} lei
        </p>
      </div>
      <div className="mt-ar-3">
        <ProgressBar value={target.saved} max={target.total} />
      </div>
      <p className="mt-ar-2 text-note text-ink-muted">
        {toGo > 0 ? `${formatLeiWhole(toGo)} lei to go. Money you keep goes here.` : "Reached."}
      </p>
    </Card>
  )
}
