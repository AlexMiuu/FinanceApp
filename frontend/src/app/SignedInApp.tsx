import { useMemo } from "react"
import { useAuth } from "@/auth/AuthContext"
import { deleteAccount, exportMyData } from "@/lib/api"
import { clearArgaliStorage } from "@/lib/storage"
import { ROUTES, redirect } from "@/lib/route"
import type { AccountActions } from "@/features/profile/ProfileScreen"
import AppShell from "./AppShell"
import type { Me } from "./me"
import type { SharingVariant } from "./store"
import type { FirstDay } from "./firstDay"

/** The person's data from the server as a JSON download: account and expenses (GDPR). */
async function downloadMyData() {
  const { user, expenses } = await exportMyData()
  const payload = { exportedAt: new Date().toISOString(), user, expenses }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `argali-data-export-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

/**
 * Joins the app to the real session. Sign-in, sign-out, export and deletion talk
 * to the backend; every figure on the screens is still the sample month, until
 * BUILD-PLAN step 9 replaces the store.
 */
export default function SignedInApp({
  demo,
  firstDay,
}: {
  /** Development only: run the app on the sample data with no session. */
  demo?: { me: Me; sharing?: SharingVariant }
  /** What first-day setup chose, when the person has just finished it. */
  firstDay?: FirstDay
}) {
  const { user, logout } = useAuth()

  const account = useMemo<AccountActions>(
    () => ({
      signOut: logout,
      exportData: downloadMyData,
      async deleteAccount() {
        await deleteAccount()
        // logout() clears Argali's browser storage too; this covers the window
        // between the account going away and the sign-out request coming back.
        clearArgaliStorage()
        // Signed out onto sign-in, which says the data is gone (signin.deleted).
        redirect(`${ROUTES.signin}?deleted=1`)
        await logout()
      },
    }),
    [logout]
  )

  const me = demo?.me ?? { name: user?.displayName ?? "", email: user?.email ?? "" }

  return <AppShell me={me} account={account} sharing={demo?.sharing} demo={Boolean(demo)} firstDay={firstDay} />
}
