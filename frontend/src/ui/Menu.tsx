import { useEffect, useRef, type ReactNode, type RefObject } from "react"
import { cn } from "@/lib/utils"

/**
 * The avatar menu on Home. A popover, not a sheet: it closes on an outside press
 * or Escape and gives focus back to the avatar, and it never traps focus, because
 * two items do not warrant a dialog.
 */
export function Menu({
  open,
  onClose,
  anchorRef,
  label,
  children,
  className,
}: {
  open: boolean
  onClose: () => void
  /** The button that opens the menu. A press on it is its own toggle, not an outside press. */
  anchorRef: RefObject<HTMLButtonElement | null>
  label: string
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    ref.current?.querySelector<HTMLElement>("button")?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation()
        onCloseRef.current()
        anchorRef.current?.focus()
      }
    }
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!ref.current?.contains(target) && !anchorRef.current?.contains(target)) onCloseRef.current()
    }
    document.addEventListener("keydown", onKeyDown, true)
    document.addEventListener("pointerdown", onPointerDown, true)
    return () => {
      document.removeEventListener("keydown", onKeyDown, true)
      document.removeEventListener("pointerdown", onPointerDown, true)
    }
  }, [open, anchorRef])

  if (!open) return null

  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className={cn(
        "absolute left-0 top-[52px] z-20 min-w-[180px] overflow-hidden rounded-control bg-card py-ar-1 text-ink shadow-nav",
        className
      )}
    >
      {children}
    </div>
  )
}

export function MenuItem({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-target w-full items-center px-ar-4 text-label text-ink hover:bg-tint focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ink"
    >
      {children}
    </button>
  )
}
