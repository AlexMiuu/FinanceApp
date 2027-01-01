import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import type { ISODate } from "@/domain"
import { ApiError } from "@/lib/api"
import type {
  Balance,
  Incomes,
  Inbox,
  Partnership,
  SharedExpense,
  SharedGoal,
  SharingBackend,
  SplitSuggestion,
} from "@/lib/sharingApi"
import { useUndoToast } from "@/ui/Toast"

/**
 * The Shared screen's data, from sharing-service (or the demo). Unlike the rest of the app this is
 * real: BUILD-PLAN step 9 has not replaced the mock store yet, but Shared is backed end to end.
 *
 * Every action is a request; the screen refreshes after each, on focus, and every 30 seconds while
 * open, so a partner's answer shows up without a reload. Errors come back as the server's own
 * sentence (it writes them for people) and go to the toast.
 */

export type SharingData = {
  partnership: Partnership
  inbox: Inbox
  code: string | null
  /** Only while sharing. */
  expenses: SharedExpense[]
  balance: Balance | null
  goals: SharedGoal[]
  incomes: Incomes | null
  suggestion: SplitSuggestion | null
}

type SharingState = {
  backend: SharingBackend
  today: ISODate
  data: SharingData | null
  loading: boolean
  /** Set when the server could not be reached at all. */
  failed: boolean
  /** Bumped after every change, so parts that load their own data (the log) know to reload. */
  version: number
  refresh: () => Promise<void>
  /** Runs an action, refreshes, and says what happened; false when the server refused. */
  run: (action: () => Promise<unknown>, done?: string) => Promise<boolean>
}

const SharingContext = createContext<SharingState | null>(null)

const REFRESH_MS = 30_000

export function SharingProvider({
  backend,
  today,
  children,
}: {
  backend: SharingBackend
  today: ISODate
  children: ReactNode
}) {
  const toast = useUndoToast()
  const [data, setData] = useState<SharingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [version, setVersion] = useState(0)
  const live = useRef(true)

  const refresh = useCallback(async () => {
    try {
      const [partnership, inbox] = await Promise.all([backend.partnership(), backend.inbox()])
      const sharing = partnership.status === "ACTIVE"
      const [code, expenses, balance, goals, incomes, suggestion] = await Promise.all([
        sharing ? Promise.resolve(null) : backend.code().then((c) => c.code),
        sharing ? backend.expenses() : Promise.resolve([]),
        sharing ? backend.balance() : Promise.resolve(null),
        sharing ? backend.goals() : Promise.resolve([]),
        sharing ? backend.incomes() : Promise.resolve(null),
        sharing ? backend.splitSuggestion() : Promise.resolve(null),
      ])
      if (!live.current) return
      setData({ partnership, inbox, code, expenses, balance, goals, incomes, suggestion })
      setFailed(false)
    } catch {
      if (live.current) setFailed(true)
    } finally {
      if (live.current) setLoading(false)
    }
  }, [backend])

  useEffect(() => {
    live.current = true
    void refresh()
    const onFocus = () => void refresh()
    window.addEventListener("focus", onFocus)
    const timer = window.setInterval(() => void refresh(), REFRESH_MS)
    return () => {
      live.current = false
      window.removeEventListener("focus", onFocus)
      window.clearInterval(timer)
    }
  }, [refresh])

  const run = useCallback(
    async (action: () => Promise<unknown>, done?: string) => {
      try {
        await action()
        if (done) toast(done)
        return true
      } catch (e) {
        toast(e instanceof ApiError && e.message ? e.message : "That did not go through. Try again.")
        return false
      } finally {
        await refresh()
        setVersion((v) => v + 1)
      }
    },
    [refresh, toast]
  )

  const value = useMemo(
    () => ({ backend, today, data, loading, failed, version, refresh, run }),
    [backend, today, data, loading, failed, version, refresh, run]
  )
  return <SharingContext.Provider value={value}>{children}</SharingContext.Provider>
}

export function useSharing(): SharingState {
  const ctx = useContext(SharingContext)
  if (!ctx) throw new Error("useSharing must be used inside SharingProvider")
  return ctx
}
