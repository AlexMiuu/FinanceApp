import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import copy from "@/i18n/public-pages.json"
import { countLabel, fill, type Locale } from "@/i18n/plural"
import { formatLeiWhole, type Bani } from "@/domain"
import { STORAGE_REGISTRY, readStored, writeStored } from "@/lib/storage"

/**
 * The signed-out pages' copy, Romanian by default (handoff-public rule 2).
 *
 * Every string comes from i18n/public-pages.json; `t` fills its placeholders. The
 * signed-in app is still English only, so the language lives here and only the
 * public pages set <html lang>.
 */

export type CopyKey = keyof typeof copy

type I18n = {
  locale: Locale
  setLocale: (next: Locale) => void
  t: (key: CopyKey, vars?: Record<string, string>) => string
  /** "4 680": whole lei, grouped, no unit. */
  num: (b: Bani) => string
  /** "580 de lei" / "16 lei" / "1 leu": whole lei with the unit said the Romanian way. */
  lei: (b: Bani) => string
  /** "5 luni" / "1 month". */
  months: (n: number) => string
  /** "mai" / "May": the month of a 'YYYY-MM', in the current language. */
  monthName: (yyyyMm: string) => string
}

const I18nContext = createContext<I18n | null>(null)

function readLocale(): Locale {
  return readStored<Locale>(STORAGE_REGISTRY.publicLanguage, "ro") === "en" ? "en" : "ro"
}

export function PublicI18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readLocale)

  useEffect(() => {
    const html = document.documentElement
    html.lang = locale
    // The app behind these pages is English; hand <html lang> back when they go.
    return () => {
      html.lang = "en"
    }
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    writeStored(STORAGE_REGISTRY.publicLanguage, next)
  }, [])

  const value = useMemo<I18n>(() => {
    const monthFormat = new Intl.DateTimeFormat(locale === "ro" ? "ro-RO" : "en-GB", { month: "long", timeZone: "UTC" })
    return {
      locale,
      setLocale,
      t: (key, vars) => fill(copy[key][locale], vars),
      num: formatLeiWhole,
      lei: (b) => {
        const whole = Math.round(Math.abs(b) / 100)
        return countLabel(whole, "leu", locale, formatLeiWhole(b))
      },
      months: (n) => countLabel(n, "month", locale),
      monthName: (yyyyMm) =>
        monthFormat.format(new Date(Date.UTC(Number(yyyyMm.slice(0, 4)), Number(yyyyMm.slice(5, 7)) - 1, 1))),
    }
  }, [locale, setLocale])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error("useI18n must be used inside PublicI18nProvider")
  return ctx
}
