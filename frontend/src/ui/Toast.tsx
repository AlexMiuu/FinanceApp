import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"

/**
 * Undo instead of confirm.
 *
 * Anything that changes money, sharing or the limit applies immediately and ends
 * here: one toast at a time, 8 seconds, `role="status"`. Undo reverses the change
 * and the toast then says what was undone. The only "are you sure" in the product
 * is deleting the account, and it does not use this.
 */

const TOAST_MS = 8000

type Toast = {
  id: number
  message: string
  /** Absent when there is nothing to reverse. */
  undo?: () => void
  /** What the toast says once Undo has been pressed ("Removed Mega Image"). */
  undoneMessage?: string
}

type ToastApi = {
  /** `undo` is run when the user presses Undo; `undoneMessage` is shown afterwards. */
  show: (message: string, undo?: () => void, undoneMessage?: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)

export function UndoToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const nextId = useRef(0)

  const clearTimer = () => {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
  }

  const show = useCallback<ToastApi["show"]>((message, undo, undoneMessage) => {
    clearTimer()
    nextId.current += 1
    setToast({ id: nextId.current, message, undo, undoneMessage })
  }, [])

  useEffect(() => {
    if (!toast) return
    timer.current = setTimeout(() => setToast(null), TOAST_MS)
    return clearTimer
  }, [toast])

  useEffect(() => clearTimer, [])

  function onUndo() {
    if (!toast?.undo) return
    toast.undo()
    show(toast.undoneMessage ?? "Change undone")
  }

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {/* Always mounted so a screen reader hears the change, not the region appearing. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-ar-4 bottom-[96px] z-40 flex justify-center desktop:bottom-ar-6"
      >
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-auto flex w-full max-w-tablet items-center justify-between gap-ar-4 rounded-toast bg-ink px-ar-4 py-[14px] text-note font-medium text-page"
          >
            <span>{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={onUndo}
                className="-my-ar-2 min-h-target flex-none px-ar-1 font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-page"
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

/** `toast(message, undo?, undoneMessage?)` — the call sites read as one sentence. */
export function useUndoToast(): ToastApi["show"] {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error("useUndoToast must be used inside UndoToastProvider")
  return ctx.show
}
