import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { ROUTES, goBack, navigate, usePath } from "@/lib/route"
import type { CategoryKey, Expense } from "@/domain"
import { UndoToastProvider } from "@/ui/Toast"
import { FloatingNav, Sidebar, type NavKey } from "@/ui/Navigation"
import { HomeScreen } from "@/features/home/HomeScreen"
import { ActivityScreen } from "@/features/activity/ActivityScreen"
import { InsightsScreen } from "@/features/insights/InsightsScreen"
import { GoalsScreen } from "@/features/goals/GoalsScreen"
import { SharedScreen } from "@/features/shared/SharedScreen"
import { createDemoBackend } from "@/features/shared/demoBackend"
import { sharingApi } from "@/lib/sharingApi"
import { ProfileScreen, type AccountActions } from "@/features/profile/ProfileScreen"
import { AddOverlay } from "@/features/add/AddOverlay"
import { ImportSheet } from "@/features/import/ImportSheet"
import { StoreProvider, useStore, type SharingVariant } from "./store"
import { todayLocal } from "./dates"
import type { FirstDay } from "./firstDay"
import { MeProvider, type Me } from "./me"
import { emptyFilters, type Filters } from "./activityFilters"
import { DesktopTitle, ProfileHeader, SharedHeader, TabHeader } from "./Headers"

/** The signed-in app: six screens, the Add and Import overlays, and the navigation. */

type ScreenKey = "home" | "activity" | "insights" | "goals" | "shared" | "profile"

const SCREEN_AT: Record<string, ScreenKey> = {
  [ROUTES.home]: "home",
  [ROUTES.activity]: "activity",
  [ROUTES.insights]: "insights",
  [ROUTES.goals]: "goals",
  [ROUTES.shared]: "shared",
  [ROUTES.profile]: "profile",
}

const TITLE: Record<ScreenKey, string> = {
  home: "Home",
  activity: "Activity",
  insights: "Insights",
  goals: "Goals",
  shared: "Shared",
  profile: "Profile",
}

const TABS: ScreenKey[] = ["home", "activity", "insights", "goals"]

export default function AppShell({
  me,
  account,
  sharing,
  demo = false,
  firstDay,
}: {
  me: Me
  account: AccountActions
  sharing?: SharingVariant
  /** Development only: run Shared on its in-memory demo instead of sharing-service. */
  demo?: boolean
  /** Just finished first-day setup: start the store from what was chosen there. */
  firstDay?: FirstDay
}) {
  return (
    <MeProvider me={me}>
      <StoreProvider sharing={sharing} firstDay={firstDay}>
        <UndoToastProvider>
          <Screens account={account} userName={me.name} demoSharing={demo ? (sharing ?? "active") : null} />
        </UndoToastProvider>
      </StoreProvider>
    </MeProvider>
  )
}

type Adding = { editing: Expense | null; split: boolean }

function Screens({
  account,
  userName,
  demoSharing,
}: {
  account: AccountActions
  userName: string
  demoSharing: SharingVariant | null
}) {
  const path = usePath()
  const screen = SCREEN_AT[path] ?? "home"
  const mainRef = useRef<HTMLElement>(null)

  // `?add` opens straight into Add expense, so it can be bookmarked or shortcut.
  const [adding, setAdding] = useState<Adding | null>(() =>
    new URLSearchParams(window.location.search).has("add") ? { editing: null, split: false } : null
  )
  const [importing, setImporting] = useState(false)
  const [activity, setActivity] = useState<{ filters: Filters; visit: number }>({ filters: emptyFilters, visit: 0 })

  const openAdd = useCallback((split = false) => setAdding({ editing: null, split }), [])
  // Shared is backed by sharing-service, not the mock store; the demo keeps the sample month's today.
  const { data: storeData } = useStore()
  const sharingBackend = useMemo(
    () => (demoSharing ? createDemoBackend(demoSharing, storeData.today) : sharingApi),
    // One backend per session: the demo holds its state in memory.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [demoSharing]
  )
  const sharingToday = demoSharing ? storeData.today : todayLocal()
  const closeAdd = useCallback(() => setAdding(null), [])
  const openImport = useCallback(() => {
    setAdding(null)
    setImporting(true)
  }, [])

  const go = useCallback((next: string) => {
    if (next === ROUTES.activity) setActivity((a) => ({ filters: emptyFilters, visit: a.visit + 1 }))
    navigate(next)
  }, [])

  function openCategory(key: CategoryKey) {
    setActivity((a) => ({ filters: { ...emptyFilters, categories: [key] }, visit: a.visit + 1 }))
    navigate(ROUTES.activity)
  }

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("add")) {
      window.history.replaceState(window.history.state, "", window.location.pathname)
    }
  }, [])

  // The page behind the app takes the new palette while the app is mounted.
  useLayoutEffect(() => {
    document.documentElement.dataset.shell = "argali"
    return () => {
      delete document.documentElement.dataset.shell
    }
  }, [])

  // A new screen starts at the top, with focus on its content so a screen reader says so.
  const lastScreen = useRef(screen)
  useEffect(() => {
    document.title = screen === "home" ? "Argali · Personal Finance" : `${TITLE[screen]} · Argali`
    if (lastScreen.current === screen) return
    lastScreen.current = screen
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [screen])

  // N opens Add expense, unless the user is typing or something is already open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement
      if (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return
      if (document.querySelector('[role="dialog"]')) return
      e.preventDefault()
      openAdd()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [openAdd])

  const isTab = TABS.includes(screen)
  const back = () => goBack(ROUTES.home)

  return (
    <>
      <div id="argali-root" className="min-h-svh bg-page text-ink">
        <a
          href="#main"
          onClick={(e) => {
            e.preventDefault()
            mainRef.current?.focus()
          }}
          className="sr-only focus:not-sr-only focus:fixed focus:top-ar-2 focus:left-ar-2 focus:z-50 focus:rounded-pill focus:bg-ink focus:px-ar-4 focus:py-ar-3 focus:text-page"
        >
          Skip to content
        </a>

        <Sidebar
          currentPath={path}
          onNavigate={go}
          onAdd={() => openAdd()}
          onImport={() => setImporting(true)}
          userName={userName}
        />

        <div className="desktop:pl-sidebar">
          <div
            className={cn(
              "mx-auto w-full max-w-tablet desktop:max-w-content desktop:px-ar-8 desktop:pt-ar-7 desktop:pb-ar-9",
              isTab ? "pb-[112px]" : "pb-ar-7"
            )}
          >
            {(screen === "activity" || screen === "insights" || screen === "goals") && (
              <TabHeader title={TITLE[screen]} onNavigate={go} />
            )}
            {screen === "shared" && <SharedHeader onBack={back} />}
            {screen === "profile" && <ProfileHeader onBack={back} onNavigate={go} />}
            {screen !== "home" && <DesktopTitle>{TITLE[screen]}</DesktopTitle>}

            <main id="main" ref={mainRef} tabIndex={-1} className="outline-none">
              {screen === "home" && <HomeScreen onNavigate={go} />}
              {screen === "activity" && (
                <ActivityScreen
                  key={activity.visit}
                  initialFilters={activity.filters}
                  onEdit={(expense) => setAdding({ editing: expense, split: false })}
                  onImport={() => setImporting(true)}
                />
              )}
              {screen === "insights" && <InsightsScreen onOpenCategory={openCategory} />}
              {screen === "goals" && <GoalsScreen />}
              {screen === "shared" && <SharedScreen backend={sharingBackend} today={sharingToday} />}
              {screen === "profile" && <ProfileScreen account={account} onNavigate={go} />}
            </main>
          </div>
        </div>

        {isTab && <FloatingNav current={screen as NavKey} onNavigate={go} onAdd={() => openAdd()} />}
      </div>

      <AddOverlay
        open={adding !== null}
        onClose={closeAdd}
        onOpenImport={openImport}
        editing={adding?.editing}
        splitDefault={adding?.split}
      />
      <ImportSheet open={importing} onClose={() => setImporting(false)} />
    </>
  )
}
