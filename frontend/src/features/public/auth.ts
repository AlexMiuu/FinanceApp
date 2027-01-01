import { useEffect, useState } from "react"
import { ApiError, oauthProviders } from "@/lib/api"
import type { CopyKey } from "./i18n"

/**
 * What the auth screens need from the backend that exists today: register, login and
 * Google. The code check, password reset and Apple are not on the server yet
 * (handoff-public API-NEEDS; BUILD-PLAN step 4) and are mocked where they are used.
 */

/** The server's answer, said the way the catalogue says it (OPEN-QUESTIONS P6, unreviewed). */
export function authErrorKey(err: unknown, wrongCredentials: CopyKey | null): CopyKey {
  if (err instanceof ApiError) {
    if (err.status === 401 && wrongCredentials) return wrongCredentials
    if (err.status === 429) return "error.tooMany"
  }
  // TODO(decision): sign-up also lands here when the email already has an account
  // (409) or the deployment is closed to new accounts (403). API-NEEDS asks the
  // server to answer sign-up the same either way; until it does there is no copy
  // for either case, so both show the generic failure.
  return "error.network"
}

/** The user service wants a display name; the design's sign-up does not ask for one. */
export const displayNameFrom = (email: string): string => email.split("@")[0].slice(0, 100) || email.slice(0, 100)

/** Whether this deployment has Google configured. Assume not until it says so. */
export function useGoogleAvailable(): boolean {
  const [google, setGoogle] = useState(false)
  useEffect(() => {
    let live = true
    oauthProviders()
      .then((p) => live && setGoogle(p.google))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  return google
}

/** Hands the browser to Google; it comes back to `/?login=ok` or `/?login=error`. */
export function startGoogle(): void {
  window.location.href = "/api/v1/auth/oauth/google"
}

/**
 * OPEN-QUESTIONS P9: Google and Apple follow each provider's button rules when wired.
 * Apple is not configured on the server, so its button stays hidden until it is.
 */
export const APPLE_AVAILABLE = false
