import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { STORAGE_REGISTRY, readStored, writeStored } from "@/lib/storage"

/**
 * Theme and text size for the incoming design system.
 *
 * Theme is `data-theme="dark|light"` on <html>, dark by default — not Tailwind's
 * `dark:` variant, which the handoff rules rule out. Text size drives `--ar-ts`,
 * the multiplier every font size in argali-theme.css is calculated against.
 *
 * Both persist through lib/storage.ts rather than touching localStorage directly:
 * that registry is the repo's single record of what is kept in the browser, and
 * `npm run logic-check` asserts nothing escapes it.
 */

export type Theme = "dark" | "light"

/** Profile → Text size: Standard / Large / Largest. */
export const TEXT_SIZES = [1, 1.15, 1.3] as const
export type TextSize = (typeof TEXT_SIZES)[number]

const DEFAULT_THEME: Theme = "dark"
const DEFAULT_TEXT_SIZE: TextSize = 1

type ThemeState = {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  textSize: TextSize
  setTextSize: (size: TextSize) => void
}

const ThemeContext = createContext<ThemeState | null>(null)

/** A stored value can be anything a hand-edited localStorage holds; fall back rather than trust it. */
function readTheme(): Theme {
  return readStored<Theme>(STORAGE_REGISTRY.theme, DEFAULT_THEME) === "light" ? "light" : "dark"
}

function readTextSize(): TextSize {
  const stored = readStored<TextSize>(STORAGE_REGISTRY.textSize, DEFAULT_TEXT_SIZE)
  return TEXT_SIZES.includes(stored) ? stored : DEFAULT_TEXT_SIZE
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readTheme)
  const [textSize, setTextSizeState] = useState<TextSize>(readTextSize)

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.style.setProperty("--ar-ts", String(textSize))
  }, [textSize])

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    writeStored(STORAGE_REGISTRY.theme, next)
  }, [])

  const setTextSize = useCallback((next: TextSize) => {
    setTextSizeState(next)
    writeStored(STORAGE_REGISTRY.textSize, next)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark")
  }, [theme, setTheme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, textSize, setTextSize }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider")
  return ctx
}
