import { useEffect, useRef, useState, type RefObject } from "react"
import { useTheme } from "@/app/ThemeProvider"
import { useI18n, type CopyKey } from "./i18n"

/* ── Page plumbing ─────────────────────────────────────────────────────── */

/**
 * Each route sets document.title, starts at the top and moves focus to its headline
 * (PUBLIC-PAGES §1), so a screen reader says where it landed.
 */
export function usePage(titleKey: CopyKey, heading: RefObject<HTMLElement | null>, focus = true) {
  const { t } = useI18n()
  const title = t(titleKey)
  useEffect(() => {
    document.title = titleKey === "hero.title" ? "Argali" : `${title} · Argali`
  }, [title, titleKey])
  useEffect(() => {
    window.scrollTo(0, 0)
    if (focus) heading.current?.focus({ preventScroll: true })
    // Once per page, not per language switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // The ledger theme forces a dark colour-scheme on any page outside the app shell;
  // these pages follow the theme setting like the app does.
  useEffect(() => {
    const html = document.documentElement
    html.dataset.shell = "argali"
    return () => {
      delete html.dataset.shell
    }
  }, [])
}

/** Profile → Reduce motion or the OS setting. */
export function useMotionOff(): boolean {
  return useTheme().motionOff
}

/** A value that settles: what a live region reads, so it is not read on every keystroke. */
export function useSettled<T>(value: T, ms = 700): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), ms)
    return () => window.clearTimeout(id)
  }, [value, ms])
  return settled
}

/** Fade and rise once when the section first enters the view. */
export function useReveal<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null)
  const motionOff = useMotionOff()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (motionOff || typeof IntersectionObserver === "undefined") {
      el.classList.add("is-in")
      return
    }
    el.classList.add("pub-reveal")
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in")
            io.unobserve(entry.target)
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [motionOff])
  return ref
}
