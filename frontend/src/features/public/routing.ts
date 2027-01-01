import { ROUTES } from "@/lib/route"
import type { Stage } from "./plan"

export type Screen = "landing" | "signup" | "signin" | "verify" | "setup" | "app"

/** The signed-in app's own paths. Signed out, they ask for sign-in and keep the path. */
const APP_PATHS: string[] = [ROUTES.activity, ROUTES.insights, ROUTES.goals, ROUTES.shared, ROUTES.profile]
const PUBLIC_PATHS: string[] = [ROUTES.signup, ROUTES.signin, ROUTES.verify, ROUTES.setup]

/**
 * Which screen a path shows, and where the address bar should say it is (`to`;
 * null when it is already right). PUBLIC-PAGES §1:
 *  - signed in: `/`, `/signup` and `/signin` show Home; a new account is held on
 *    the code check and then first day until setup is finished;
 *  - signed out: landing, sign up and sign in; the code and first day need an account.
 * The old `/calculator-salariu` page is the landing page now.
 */
export function resolveRoute(
  path: string,
  search: string,
  signedIn: boolean,
  stage: Stage
): { screen: Screen; to: string | null } {
  const params = new URLSearchParams(search)
  if (signedIn) {
    if (stage === "verify") return { screen: "verify", to: path === ROUTES.verify ? null : ROUTES.verify }
    if (stage === "setup") return { screen: "setup", to: path === ROUTES.setup ? null : ROUTES.setup }
    if (PUBLIC_PATHS.includes(path) || path === ROUTES.salaryCalculator) return { screen: "app", to: ROUTES.home }
    // Back from Google (`?login=ok`): drop the flag.
    if (params.has("login")) return { screen: "app", to: path }
    return { screen: "app", to: null }
  }

  // Google said no: sign-in explains, then drops the flag itself.
  if (params.get("login") === "error") return { screen: "signin", to: `${ROUTES.signin}?login=error` }
  if (path === ROUTES.signup) return { screen: "signup", to: null }
  if (path === ROUTES.signin) return { screen: "signin", to: null }
  if (path === ROUTES.verify) return { screen: "signup", to: ROUTES.signup }
  if (APP_PATHS.includes(path)) return { screen: "signin", to: null }
  return { screen: "landing", to: path === ROUTES.home && !params.has("login") ? null : ROUTES.home }
}
