// The smallest routing this app needs.
//
// Argali has the signed-in app's six flat screens and the signed-out pages
// (landing, sign up, sign in, code check, first day; handoff-public). Overlays are not routes; they manage their
// own history entry in ui/overlayHistory. A routing library would be a reasonable
// call once paths need parameters or nesting; until then it would be more
// dependency than routing, and the bundle is deliberately watched here
// (see `npm run bundle-size`).
//
// nginx already serves index.html for unknown paths (`try_files ... /index.html`),
// so a deep link to a route below survives a hard refresh.

import { useEffect, useState } from "react"

/** Every path the app answers on. Anything else falls back to Home. */
export const ROUTES = {
  /** The six screens of the app. Add expense is an overlay, not a route. */
  home: "/",
  activity: "/activity",
  insights: "/insights",
  goals: "/goals",
  shared: "/shared",
  profile: "/profile",
  /** Signed out, these are the public pages; signed in, `/signup` and `/signin` show Home. */
  signup: "/signup",
  signin: "/signin",
  /** The 6-digit code after email sign-up. */
  verify: "/verify",
  /** First-day setup. The route stays until setup is finished (OPEN-QUESTIONS P3). */
  setup: "/setup",
  /** The old public calculator. The landing page replaced it; the path redirects to `/`. */
  salaryCalculator: "/calculator-salariu",
  /** The UI kit: every component, both themes, at text size 1.3. Dev only. */
  kit: "/_kit",
} as const

/** Normalised current path — no trailing slash, so `/x` and `/x/` are one route. */
function currentPath(): string {
  const path = window.location.pathname
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path
}

/** Re-renders on back/forward and on {@link navigate}. */
export function usePath(): string {
  const [path, setPath] = useState(currentPath)

  useEffect(() => {
    const onChange = () => setPath(currentPath())
    window.addEventListener("popstate", onChange)
    // pushState does not fire popstate, so navigate() announces itself.
    window.addEventListener("argali:navigate", onChange)
    return () => {
      window.removeEventListener("popstate", onChange)
      window.removeEventListener("argali:navigate", onChange)
    }
  }, [])

  return path
}

/** Client-side navigation. Falls back to a full load if history is unavailable. */
export function navigate(to: string): void {
  if (currentPath() === to) return
  try {
    // The mark lets goBack() know the entry before this one is also ours.
    window.history.pushState({ argaliRoute: true }, "", to)
    window.dispatchEvent(new Event("argali:navigate"))
  } catch {
    window.location.assign(to)
  }
}

/** Client-side redirect: swaps the current history entry rather than adding one. */
export function redirect(to: string): void {
  if (currentPath() === to && !window.location.search) return
  try {
    window.history.replaceState(window.history.state, "", to)
    window.dispatchEvent(new Event("argali:navigate"))
  } catch {
    window.location.replace(to)
  }
}

/** A screen's back arrow: step back if we came from inside the app, else go to `fallback`. */
export function goBack(fallback: string): void {
  const state = window.history.state as { argaliRoute?: boolean } | null
  if (state?.argaliRoute) window.history.back()
  else navigate(fallback)
}
