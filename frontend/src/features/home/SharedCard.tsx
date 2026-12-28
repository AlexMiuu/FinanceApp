import { cn } from "@/lib/utils"
import { formatLeiWhole } from "@/domain"
import { useStore } from "@/app/store"
import { useDerived } from "@/app/selectors"
import { useMe } from "@/app/me"
import { Avatar, PendingAvatar } from "@/ui/Avatar"
import { ChevronRightIcon } from "@/ui/icons"

/**
 * The Shared card on Home, in each of the five sharing states. Every one of them
 * is a way into the Shared page.
 */
export function SharedCard({ onOpen, className }: { onOpen: () => void; className?: string }) {
  const { data } = useStore()
  const d = useDerived()
  const me = useMe()
  const partner = data.partnerName
  const owes = d.settlement.owes

  const content = (() => {
    const them = <Avatar name={partner} size={44} variant="outline" />
    switch (data.sharing) {
      case "nobody":
        return {
          them: <PendingAvatar glyph="+" size={44} />,
          title: "Share with someone",
          detail: "Split rent, groceries and bills",
          figure: null,
        }
      case "invited":
        return {
          them: <PendingAvatar glyph="?" size={44} />,
          title: "Invite sent",
          detail: "Waiting for them to join",
          figure: null,
        }
      case "joined":
        return { them, title: "Shared", detail: `With ${partner} · nothing yet`, figure: null }
      default:
        if (owes === 0) return { them, title: "Shared", detail: "Nobody owes anything", figure: "All even" }
        return {
          them,
          title: "Shared",
          detail: owes > 0 ? `${partner} owes you` : `You owe ${partner}`,
          figure: `${formatLeiWhole(owes)} lei`,
        }
    }
  })()

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex min-h-row w-full items-center gap-ar-3 rounded-card bg-card px-ar-4 py-ar-4 text-left transition-colors",
        "hover:bg-tint focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink",
        className
      )}
    >
      <span className="flex flex-none items-center -space-x-ar-3">
        <Avatar name={me.name} size={44} />
        {content.them}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-body-strong text-ink">{content.title}</span>
        <span className="block text-note text-ink-muted">{content.detail}</span>
      </span>
      {content.figure && (
        <span className="flex-none font-display text-amount-row text-ink tabular-nums">{content.figure}</span>
      )}
      <ChevronRightIcon size={20} className="flex-none text-ink-muted" />
    </button>
  )
}
