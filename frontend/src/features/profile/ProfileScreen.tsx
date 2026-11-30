import { useState } from "react"
import { formatLeiWhole } from "@/domain"
import { useStore } from "@/app/store"
import { useDerived } from "@/app/selectors"
import { useMe } from "@/app/me"
import { TEXT_SIZES, useTheme, type TextSize } from "@/app/ThemeProvider"
import { useUndoToast } from "@/ui/Toast"
import { Card, DisplayHeading } from "@/ui/Card"
import { Button, IconButton } from "@/ui/Button"
import { Choices } from "@/ui/Chip"
import { SettingRow, Switch } from "@/ui/Field"
import { Sheet } from "@/ui/Sheet"
import { ChevronRightIcon, CloseIcon } from "@/ui/icons"
import { shortDate } from "@/app/dates"
import { ROUTES } from "@/lib/route"

/**
 * The three things that act on the real account. They are passed in rather than
 * mocked: signing out, exporting and deleting already work against the backend,
 * and the redesign must not take away a person's right to their data.
 */
export interface AccountActions {
  signOut: () => Promise<void>
  exportData: () => Promise<void>
  deleteAccount: () => Promise<void>
}

const SIZE_LABEL: Record<TextSize, string> = { 1: "Standard", 1.15: "Large", 1.3: "Largest" }

export function ProfileScreen({
  account,
  onNavigate,
}: {
  account: AccountActions
  onNavigate: (path: string) => void
}) {
  const { data, actions } = useStore()
  const d = useDerived()
  const me = useMe()
  const toast = useUndoToast()
  const { theme, setTheme, textSize, setTextSize, reduceMotion, setReduceMotion } = useTheme()
  const [helpOpen, setHelpOpen] = useState(false)

  const pending = data.pendingLimit
  const limitSummary = `${formatLeiWhole(d.limitToday)} lei a day${
    pending ? `, ${formatLeiWhole(pending.perDay)} from ${shortDate(pending.from)}` : ""
  }`

  const sharedSummary =
    data.sharing === "nobody"
      ? "Not set up"
      : data.sharing === "invited"
        ? "Invite sent"
        : data.shared.length === 0
          ? "Nothing shared yet"
          : d.settlement.owes === 0
            ? "All even"
            : d.settlement.owes > 0
              ? `${data.partnerName} owes you ${formatLeiWhole(d.settlement.owes)} lei`
              : `You owe ${data.partnerName} ${formatLeiWhole(d.settlement.owes)} lei`

  return (
    <div className="mx-auto flex w-full max-w-tablet flex-col gap-ar-4 px-ar-4 desktop:mx-0 desktop:px-0">
      <Card className="flex items-center gap-ar-4 py-ar-4">
        <span
          aria-hidden="true"
          className="grid size-[60px] flex-none place-items-center rounded-control bg-block-ok text-empty-heading text-on-block"
        >
          {me.name.trim()[0]?.toUpperCase()}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-heading text-ink">{me.name}</h2>
          <p className="truncate text-body text-ink-muted">{me.email}</p>
        </div>
      </Card>

      <p className="rounded-card border border-dashed border-edge px-ar-4 py-ar-3 text-note text-ink-muted">
        Sample data. These screens do not show your own records yet.
      </p>

      <Card className="flex flex-col gap-ar-5">
        <div className="flex flex-col gap-ar-3">
          <DisplayHeading>Theme</DisplayHeading>
          <Choices
            label="Theme"
            value={theme}
            onChange={setTheme}
            options={[
              { value: "dark", label: "Dark" },
              { value: "light", label: "Light" },
            ]}
          />
        </div>
        <div className="flex flex-col gap-ar-3">
          <DisplayHeading>Text size</DisplayHeading>
          <Choices
            label="Text size"
            value={textSize}
            onChange={setTextSize}
            options={TEXT_SIZES.map((size) => ({ value: size, label: SIZE_LABEL[size] }))}
          />
        </div>
        <div className="flex flex-col gap-ar-3">
          <DisplayHeading>Language</DisplayHeading>
          {/* TODO(decision #7): Romanian copy is not written yet. */}
          <Choices
            label="Language"
            value="en"
            onChange={(next) => {
              if (next === "ro") toast("Romanian is not part of this preview yet")
            }}
            options={[
              { value: "en", label: "English" },
              { value: "ro", label: "Română" },
            ]}
          />
        </div>
      </Card>

      <Card className="py-ar-2">
        <SettingRow label="Reduce motion" description="Turns off sliding sheets, rolling numbers and stamps.">
          <Switch label="Reduce motion" checked={reduceMotion} onChange={setReduceMotion} />
        </SettingRow>
        <div className="border-t border-line">
          <SettingRow label="Evening reminder" description="A nudge at 20:00 on days with nothing logged.">
            <Switch label="Evening reminder" checked={data.eveningReminder} onChange={actions.setEveningReminder} />
          </SettingRow>
        </div>
      </Card>

      <Card className="py-ar-2">
        <NavRow label="Daily limit" value={limitSummary} onClick={() => onNavigate(ROUTES.goals)} />
        <NavRow label="Shared" value={sharedSummary} onClick={() => onNavigate(ROUTES.shared)} />
        <NavRow label="Help" value="What the numbers mean" onClick={() => setHelpOpen(true)} />
      </Card>

      <DataAndAccount account={account} />

      <HelpSheet open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  )
}

function NavRow({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-row w-full items-center justify-between gap-ar-3 rounded-control py-ar-2 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <span className="min-w-0">
        <span className="block text-label text-ink">{label}</span>
        <span className="block text-note text-ink-muted">{value}</span>
      </span>
      <ChevronRightIcon size={20} className="flex-none text-ink-muted" />
    </button>
  )
}

function DataAndAccount({ account }: { account: AccountActions }) {
  const toast = useUndoToast()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>, failure: string, success?: string) {
    setBusy(true)
    setError(null)
    try {
      await action()
      if (success) toast(success)
    } catch {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="flex flex-col gap-ar-2">
      <Button
        variant="secondary"
        full
        onClick={() => {
          if (!busy) void run(account.exportData, "The export did not work. Try again.", "Data export downloaded")
        }}
      >
        Export my data
      </Button>

      {/* The one are-you-sure in the product: this cannot be undone. */}
      {confirming ? (
        <div role="group" aria-labelledby="delete-question" className="rounded-card border-2 border-edge p-ar-4">
          <p id="delete-question" className="text-body-strong text-ink">
            Delete your account and everything in it? This cannot be undone.
          </p>
          <div className="mt-ar-3 flex flex-col gap-ar-2">
            <Button variant="secondary" full onClick={() => setConfirming(false)}>
              Keep my data
            </Button>
            <Button
              variant="secondary"
              full
              inactive={busy}
              onClick={() => void run(account.deleteAccount, "Your data was not deleted. Try again.")}
            >
              Yes, delete everything
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="secondary" full onClick={() => setConfirming(true)}>
          Delete my data
        </Button>
      )}

      <Button variant="secondary" full onClick={() => void run(account.signOut, "Sign out did not work. Try again.")}>
        Sign out
      </Button>

      {error && (
        <p role="alert" className="text-note text-over-text">
          {error}
        </p>
      )}
    </Card>
  )
}

/** TODO(decision #16): the design lists Help but does not write it. */
const EXPLAINERS = [
  {
    term: "Daily limit",
    text: "What you plan to spend in a day at most. It changes only on a Monday, once a week, so each amount gets seven days to become a habit.",
  },
  {
    term: "Left this week",
    text: "Every day’s limit this week, minus what you have spent so far. A day under the limit leaves more for the rest of the week.",
  },
  {
    term: "Ghost balance",
    text: "What your account would hold if every day this month had stayed under the limit. Not your money.",
  },
]

function HelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} labelledBy="help-title">
      <div className="flex flex-col gap-ar-4 px-ar-4 pt-ar-4 pb-ar-6">
        <header className="flex items-center justify-between gap-ar-3">
          <h2 id="help-title" className="font-display text-empty-heading font-extrabold uppercase">
            Help
          </h2>
          <IconButton label="Close" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </header>
        <dl className="flex flex-col gap-ar-4">
          {EXPLAINERS.map((item) => (
            <div key={item.term}>
              <dt className="text-body-strong text-ink">{item.term}</dt>
              <dd className="mt-ar-1 text-body text-ink-muted">{item.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Sheet>
  )
}
