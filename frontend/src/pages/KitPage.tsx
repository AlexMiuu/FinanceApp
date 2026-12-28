import { useState } from "react"
import { lei } from "@/domain"
import { TEXT_SIZES, useTheme } from "@/app/ThemeProvider"
import { Button, IconButton } from "@/ui/Button"
import { Chip, Choices, Segment } from "@/ui/Chip"
import { Card, CardHead, DisplayHeading, ProgressBar, Stamp } from "@/ui/Card"
import { ColourBlock, HeroNumber, StatusPill } from "@/ui/ColourBlock"
import { Disclosure, SettingRow, Switch, TextField } from "@/ui/Field"
import { Avatar, PendingAvatar } from "@/ui/Avatar"
import { GhostBar } from "@/ui/GhostBar"
import { Sheet } from "@/ui/Sheet"
import { UndoToastProvider, useUndoToast } from "@/ui/Toast"
import { CloseIcon, ImportIcon, Wordmark } from "@/ui/icons"

/** The UI kit on one page, for checking components in both themes and at every text size. Development only. */
export default function KitPage() {
  return (
    <UndoToastProvider>
      <Kit />
    </UndoToastProvider>
  )
}

function Kit() {
  const { theme, toggleTheme, textSize, setTextSize } = useTheme()
  const toast = useUndoToast()
  const [value, setValue] = useState(148)
  const [on, setOn] = useState(false)
  const [kind, setKind] = useState<"out" | "in">("out")
  const [open, setOpen] = useState(false)
  const [sheet, setSheet] = useState(false)

  return (
    <>
      <div id="argali-root" className="min-h-svh bg-page text-ink">
        <main className="mx-auto flex max-w-tablet flex-col gap-ar-4 p-ar-4">
          <h1 className="text-heading">UI kit</h1>
          <div className="flex flex-wrap gap-ar-2">
            <Button variant="secondary" onClick={toggleTheme}>
              Theme: {theme}
            </Button>
            <Choices
              label="Text size"
              value={textSize}
              onChange={setTextSize}
              options={TEXT_SIZES.map((size) => ({ value: size, label: `${size}×` }))}
            />
          </div>

          {[false, true].map((over) => (
            <ColourBlock key={String(over)} over={over}>
              <div className="flex flex-col items-center gap-ar-3">
                <Wordmark />
                <HeroNumber value={over ? 52 : value} label={`${over ? 52 : value} lei`} />
                <StatusPill onFlip={() => setValue((v) => (v === 148 ? 248 : 148))} label="162 of 310 lei spent. Flip.">
                  162 of 310 lei spent
                </StatusPill>
              </div>
            </ColourBlock>
          ))}

          <Button full>Add 45 lei</Button>
          <Button full inactive>
            Enter an amount
          </Button>
          <Button full variant="secondary">
            Mark as settled
          </Button>
          <div className="flex flex-wrap items-center gap-ar-2">
            <Button variant="ghost">Ghost</Button>
            <IconButton label="Import expenses">
              <ImportIcon />
            </IconButton>
            <Chip suggestion>Food</Chip>
            <Chip pressed={on} onClick={() => setOn(!on)}>
              Split with Mihai
            </Chip>
            <Chip soft>Lunch 38</Chip>
            <Stamp>5 of 6 days under</Stamp>
            <Avatar name="Ana" />
            <Avatar name="Mihai" variant="outline" />
            <PendingAvatar glyph="+" size={44} />
          </div>
          <Segment
            label="Went out or came in"
            value={kind}
            onChange={setKind}
            options={[
              { value: "out", label: "Went out" },
              { value: "in", label: "Came in" },
            ]}
          />
          <TextField label="What was it" hint="optional" placeholder="Mega Image, coffee, Bolt…" />
          <TextField label="Amount" error="Enter 50 to 2 000" />
          <Disclosure label="Day and repeat" value="Today" open={open} onToggle={() => setOpen(!open)}>
            <p className="text-note text-ink-muted">Folded until needed.</p>
          </Disclosure>

          <Card>
            <CardHead title="In your account" amount={lei(4230)} />
            <ProgressBar value={450} max={1200} className="mt-ar-3" />
            <SettingRow label="Reduce motion" description="Turns off rolling numbers.">
              <Switch label="Reduce motion" checked={on} onChange={setOn} />
            </SettingRow>
          </Card>
          <Card>
            <DisplayHeading>Ghost balance</DisplayHeading>
            <div className="mt-ar-3">
              <GhostBar account={lei(4230)} lost={lei(813)} />
            </div>
          </Card>

          <div className="flex gap-ar-2">
            <Button variant="secondary" onClick={() => toast("Marked as settled", () => {}, "Settling undone")}>
              Show toast
            </Button>
            <Button variant="secondary" onClick={() => setSheet(true)}>
              Open sheet
            </Button>
          </div>
        </main>
      </div>

      <Sheet open={sheet} onClose={() => setSheet(false)} labelledBy="kit-sheet-title">
        <div className="flex items-center justify-between p-ar-4">
          <h2 id="kit-sheet-title" className="text-heading">
            A sheet
          </h2>
          <IconButton label="Close" onClick={() => setSheet(false)}>
            <CloseIcon />
          </IconButton>
        </div>
      </Sheet>
    </>
  )
}
