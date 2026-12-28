import { Suspense, lazy } from "react"
import { AuthProvider, useAuth } from "@/auth/AuthContext"
import { ROUTES, usePath } from "@/lib/route"
import type { SharingVariant } from "@/app/store"

// The halves of the app never render together, so none belongs in another's
// download: a signed-out visitor pays for the screen they actually landed on.
const AuthPage = lazy(() => import("@/pages/AuthPage"))
const SignedInApp = lazy(() => import("@/app/SignedInApp"))
const SalaryCalculatorPage = lazy(() => import("@/pages/SalaryCalculatorPage"))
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

function Loading() {
  return (
    <main className="flex min-h-svh items-center justify-center">
      <p className="text-muted-foreground text-sm">Loading…</p>
    </main>
  )
}

function Shell() {
  const { user, loading } = useAuth()
  const path = usePath()

  // Answered before the session is known: the calculator is the one page that
  // does not care whether anyone is signed in, and waiting on the auth check
  // would make a stranger stare at a spinner for no reason.
  if (path === ROUTES.salaryCalculator) {
    return (
      <Suspense fallback={<Loading />}>
        <SalaryCalculatorPage />
      </Suspense>
    )
  }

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

  if (loading) return <Loading />

  return <Suspense fallback={<Loading />}>{user ? <SignedInApp /> : <AuthPage />}</Suspense>
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  )
}
