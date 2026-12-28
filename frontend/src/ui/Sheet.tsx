import { useEffect, useRef, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"
import { closeOverlay, isTopOverlay, openOverlay, type OverlayEntry } from "./overlayHistory"

/**
 * The one overlay primitive: Add, Import, Filter and Help all use it.
 *
 * It owns the four behaviours the spec asks of every overlay — focus moves inside
 * on open and returns to the opener on close, the page behind is `inert`, Escape
 * closes the topmost one, and the browser Back button closes it too (see
 * overlayHistory).
 */

const FOCUSABLE =
  'a[href],button:not([disabled]):not([tabindex="-1"]),input:not([disabled]):not([type="file"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

export type SheetVariant =
  /** Add expense: full screen on phone, a centred 560px sheet on tablet, a 480px right panel on desktop. */
  | "panel"
  /** Filter and Help: a bottom sheet that stops short of the top edge. */
  | "bottom"
  /** Import: full height on phone, on the card colour. */
  | "tall"

const SHAPE: Record<SheetVariant, string> = {
  panel:
    "h-full bg-page tablet:m-auto tablet:h-auto tablet:min-h-[min(760px,92dvh)] tablet:max-h-[92dvh] tablet:max-w-tablet tablet:rounded-sheet " +
    "desktop:m-0 desktop:ml-auto desktop:h-full desktop:min-h-0 desktop:max-h-full desktop:w-panel desktop:max-w-none desktop:rounded-none desktop:border-l desktop:border-line desktop:shadow-panel",
  bottom: "mt-auto max-h-[92dvh] rounded-t-sheet bg-card tablet:m-auto tablet:max-w-tablet tablet:rounded-sheet",
  tall: "h-full bg-card tablet:m-auto tablet:h-auto tablet:min-h-[min(760px,92dvh)] tablet:max-h-[92dvh] tablet:max-w-tablet tablet:rounded-sheet",
}

type Props = {
  onClose: () => void
  /** Id of the element naming the sheet — every overlay must have one. */
  labelledBy: string
  variant?: SheetVariant
  children: ReactNode
}

export function Sheet({ open, ...props }: Props & { open: boolean }) {
  if (!open) return null
  return createPortal(<OpenSheet {...props} />, document.body)
}

function OpenSheet({ onClose, labelledBy, variant = "bottom", children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  // Held in a ref so a parent passing a fresh arrow on every render does not
  // re-run the effect below, which would move focus while the user is typing.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const entry: OverlayEntry = { close: () => onCloseRef.current() }
    openOverlay(entry)

    const node = ref.current
    const target =
      node?.querySelector<HTMLElement>("[data-autofocus]") ?? node?.querySelector<HTMLElement>(FOCUSABLE) ?? node
    target?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isTopOverlay(entry)) return
      if (e.key === "Escape") {
        e.stopPropagation()
        entry.close()
        return
      }
      if (e.key !== "Tab" || !node) return
      const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      )
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", onKeyDown, true)
    return () => {
      document.removeEventListener("keydown", onKeyDown, true)
      // Un-inert first: an element inside an inert tree cannot take focus.
      closeOverlay(entry)
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex" role="presentation">
      <div aria-hidden="true" onClick={() => onCloseRef.current()} className="absolute inset-0 bg-scrim" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={cn("relative flex w-full flex-col overflow-y-auto overscroll-contain text-ink outline-none", SHAPE[variant])}
      >
        {children}
      </div>
    </div>
  )
}
