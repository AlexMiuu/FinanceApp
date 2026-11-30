/**
 * One history entry per open overlay, so the browser Back button closes the top
 * one instead of leaving the screen.
 *
 * The bookkeeping is reconciled in a microtask rather than done as each overlay
 * opens and closes. That matters in two cases: React's development double-mount
 * (open, close, open in one tick must push exactly once), and swapping one overlay
 * for another, as Add does when it hands over to Import — the entry is reused
 * rather than popped and pushed, which would race the popstate of the pop.
 *
 * The entries carry no path change, so the router in lib/route is unaffected.
 * One consequence: do not close an overlay and navigate() in the same tick, or the
 * pop lands on top of the new route.
 */

export type OverlayEntry = { close: () => void }

const stack: OverlayEntry[] = []
let depth = 0
let ignorePops = 0
let scheduled = false
let listening = false

function reconcile() {
  scheduled = false
  if (stack.length > depth) {
    while (depth < stack.length) {
      depth += 1
      history.pushState({ argaliOverlay: depth }, "")
    }
  } else if (stack.length < depth) {
    const back = depth - stack.length
    depth = stack.length
    // history.go(-n) raises a single popstate, which is ours and not the user's.
    ignorePops += 1
    history.go(-back)
  }
}

function schedule() {
  if (scheduled) return
  scheduled = true
  queueMicrotask(reconcile)
}

function onPopState() {
  if (ignorePops > 0) {
    ignorePops -= 1
    return
  }
  if (depth === 0) return
  depth -= 1
  stack[stack.length - 1]?.close()
}

/** Everything behind the overlays. Sheets are portalled to <body>, outside it. */
function setBackgroundInert(on: boolean) {
  const root = document.getElementById("argali-root")
  if (!root) return
  if (on) root.setAttribute("inert", "")
  else root.removeAttribute("inert")
}

export function openOverlay(entry: OverlayEntry): void {
  if (!listening) {
    window.addEventListener("popstate", onPopState)
    listening = true
  }
  stack.push(entry)
  setBackgroundInert(true)
  schedule()
}

export function closeOverlay(entry: OverlayEntry): void {
  const at = stack.indexOf(entry)
  if (at === -1) return
  stack.splice(at, 1)
  setBackgroundInert(stack.length > 0)
  schedule()
}

export const isTopOverlay = (entry: OverlayEntry): boolean => stack[stack.length - 1] === entry
