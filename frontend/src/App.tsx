import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react"
import { AuthProvider, useAuth } from "@/auth/AuthContext"
import { ROUTES, redirect, usePath } from "@/lib/route"
import type { SharingVariant } from "@/app/store"
import type { FirstDay } from "@/app/firstDay"
import { PlanProvider, usePlan } from "@/features/public/PlanProvider"
import { PublicI18nProvider } from "@/features/public/i18n"
import { resolveRoute } from "@/features/public/routing"

// The halves of the app never render together, so none belongs in another's
// download: a signed-out visitor pays for the screen they actually landed on.
const LandingPage = lazy(() => import("@/features/public/LandingPage"))
const SignupPage = lazy(() => import("@/features/public/SignupPage"))
const SigninPage = lazy(() => import("@/features/public/SigninPage"))
const CodePage = lazy(() => import("@/features/public/CodePage"))
const SetupPage = lazy(() => import("@/features/public/SetupPage"))
const SignedInApp = lazy(() => import("@/app/SignedInApp"))
// Development only. The condition is constant in a production build, so the page is dropped from it.
const KitPage = import.meta.env.DEV ? lazy(() => import("@/pages/KitPage")) : null

const VARIANTS: SharingVariant[] = ["nobody", "invited", "joined", "active", "even"]

/**
 * Development only: `?demo` runs the app on the sample month with no backend and
 * no session, and `?demo&sharing=invited` picks a sharing state. Read once, so it
 * survives navigating between screens. Always null in a production build.
 */
function readDemo(): { me: { name: string; email: string }; sharing?: SharingVariant } | null {
  if (!import.meta.env.DEV) return null
  const params = new URLSearchParams(window.location.search)
  if (!params.has("demo")) return null
  const sharing = VARIANTS.find((v) => v === params.get("sharing"))
  // The person in the design's screenshots, so the two can be compared directly.
  return { me: { name: "Ana Ionescu", email: "ana.ionescu@mail.ro" }, sharing }
}

const DEMO = readDemo()

/** Waiting on the session check. Nothing to read, so nothing to translate. */
function Loading() {
  return <main aria-busy="true" className="min-h-svh bg-page" />
}

function Shell() {
  const { user, loading } = useAuth()
  const path = usePath()
  const { plan, update, clear } = usePlan()
  // What first-day setup chose, handed to the app once when setup finishes.
  const [firstDay, setFirstDay] = useState<FirstDay>()

  // A stage left over from a sign-up that never got an account (Google said no, the
  // tab was reloaded mid-request) must not hold a later sign-in on first day.
  const checked = useRef(false)
  useEffect(() => {
    if (loading || checked.current) return
    checked.current = true
    if (!user && plan.stage) update((p) => ({ ...p, stage: null }))
  }, [loading, user, plan.stage, update])

  const search = window.location.search
  const route = DEMO || loading ? null : resolveRoute(path, search, Boolean(user), plan.stage)
  const to = route?.to ?? null

  useEffect(() => {
    if (to && to !== path + window.location.search) redirect(to)
  }, [to, path])

  const finishSetup = useCallback(
    (next: FirstDay) => {
      setFirstDay(next)
      // Sent once, then cleared (PUBLIC-PAGES §1).
      clear()
      redirect(ROUTES.home)
    },
    [clear]
  )

  if (KitPage && path === ROUTES.kit) {
    return (
      <Suspense fallback={<Loading />}>
        <KitPage />
      </Suspense>
    )
  }

  if (DEMO) {
    return (
      <Suspense fallback={<Loading />}>
        <SignedInApp demo={DEMO} />
      </Suspense>
    )
  }

  if (!route) return <Loading />

  if (route.screen === "app") {
    return (
      <Suspense fallback={<Loading />}>
        <SignedInApp firstDay={firstDay} />
      </Suspense>
    )
  }

  return (
    <PublicI18nProvider>
      <Suspense fallback={<Loading />}>
        {route.screen === "landing" && <LandingPage />}
        {route.screen === "signup" && <SignupPage />}
        {route.screen === "signin" && <SigninPage />}
        {route.screen === "verify" && <CodePage />}
        {route.screen === "setup" && <SetupPage onFinish={finishSetup} />}
      </Suspense>
    </PublicI18nProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <PlanProvider>
        <Shell />
      </PlanProvider>
    </AuthProvider>
  )
}
