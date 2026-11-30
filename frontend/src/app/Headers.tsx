import { useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Menu, MenuItem } from "@/ui/Menu"
import { BackIcon, SharedIcon, Wordmark } from "@/ui/icons"
import { ROUTES } from "@/lib/route"
import { useMe } from "./me"

/**
 * The phone headers. From 1024px the sidebar takes over and each screen shows a
 * plain page title instead. Home has no header here: its colour block carries one,
 * because there the number is the title.
 */

const square =
  "grid size-target flex-none place-items-center rounded-control bg-card text-body-strong font-bold text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"

function Bar({ children }: { children: ReactNode }) {
  return <header className="flex items-center justify-between gap-ar-3 px-ar-4 pt-[14px] pb-ar-4 desktop:hidden">{children}</header>
}

function BackButton({ onBack, round = false }: { onBack: () => void; round?: boolean }) {
  return (
    <button type="button" aria-label="Back" onClick={onBack} className={cn(square, round && "rounded-pill")}>
      <BackIcon />
    </button>
  )
}

function SharedButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="Shared" onClick={onClick} className={square}>
      <SharedIcon />
    </button>
  )
}

const Title = ({ children }: { children: ReactNode }) => <h1 className="text-heading text-ink">{children}</h1>

/** Activity, Insights, Goals: avatar menu, centred title, the way to Shared. */
export function TabHeader({ title, onNavigate }: { title: string; onNavigate: (path: string) => void }) {
  const me = useMe()
  const [open, setOpen] = useState(false)
  const avatarRef = useRef<HTMLButtonElement>(null)

  return (
    <Bar>
      <div className="relative">
        <button
          ref={avatarRef}
          type="button"
          aria-label="Profile and shared expenses"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={square}
        >
          <span aria-hidden="true">{me.name.trim()[0]?.toUpperCase()}</span>
        </button>
        <Menu open={open} onClose={() => setOpen(false)} anchorRef={avatarRef} label="Profile and shared expenses">
          <MenuItem onClick={() => onNavigate(ROUTES.shared)}>Shared</MenuItem>
          <MenuItem onClick={() => onNavigate(ROUTES.profile)}>Profile</MenuItem>
        </Menu>
      </div>
      <Title>{title}</Title>
      <SharedButton onClick={() => onNavigate(ROUTES.shared)} />
    </Bar>
  )
}

export function ProfileHeader({ onBack, onNavigate }: { onBack: () => void; onNavigate: (path: string) => void }) {
  return (
    <Bar>
      <BackButton onBack={onBack} />
      <Title>Profile</Title>
      <SharedButton onClick={() => onNavigate(ROUTES.shared)} />
    </Bar>
  )
}

export function SharedHeader({ onBack }: { onBack: () => void }) {
  return (
    <Bar>
      <BackButton onBack={onBack} round />
      <h1 className="sr-only">Shared</h1>
      <Wordmark className="text-ink" />
    </Bar>
  )
}

export function DesktopTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="mb-ar-6 hidden font-display text-amount-card tracking-[0.04em] uppercase desktop:block">{children}</h1>
  )
}
