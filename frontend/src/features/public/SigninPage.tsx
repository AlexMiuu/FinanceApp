import { useEffect, useRef, useState, type FormEvent } from "react"
import { isEmail, signinError } from "@/domain"
import { useAuth } from "@/auth/AuthContext"
import { goBack, navigate, ROUTES } from "@/lib/route"
import { cn } from "@/lib/utils"
import { useI18n, type CopyKey } from "./i18n"
import { usePlan } from "./PlanProvider"
import { AuthLayout, Field, Headline, LinkButton, OutlineButton, PasswordField, PrimaryButton } from "./parts"
import { usePage } from "./hooks"
import { APPLE_AVAILABLE, authErrorKey, startGoogle, useGoogleAvailable } from "./auth"

/** A week of bars behind the question: Thursday over, Sunday still to come. Decorative. */
const WEEK = [54, 70, 46, 100, 62, 58]

/**
 * What brought the visitor here, read once from the URL and then dropped from it:
 * a failed Google sign-in, or data just deleted from Profile.
 */
function readArrival(): CopyKey | null {
  const params = new URLSearchParams(window.location.search)
  return params.get("login") === "error" ? "error.network" : params.has("deleted") ? "signin.deleted" : null
}

/** Sign in (PUBLIC-PAGES §6). */
export default function SigninPage() {
  const { t } = useI18n()
  const { clear } = usePlan()
  const { login } = useAuth()
  const heading = useRef<HTMLHeadingElement>(null)
  usePage("signin.title", heading)
  const google = useGoogleAvailable()

  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [arrival] = useState(readArrival)
  const [reset, setReset] = useState<CopyKey | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // Read once; a later reload should not show it again.
    if (window.location.search) window.history.replaceState(window.history.state, "", window.location.pathname)
  }, [])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const address = email.trim()
    const problem = signinError(address, password)
    if (problem) {
      // One message, under the field that needs it first.
      if (!isEmail(address)) {
        setErrors({ email: t(problem) })
        emailRef.current?.focus()
      } else {
        setErrors({ password: t(problem) })
        passwordRef.current?.focus()
      }
      return
    }
    setErrors({})
    setReset(null)
    setBusy(true)
    try {
      await login(address, password)
      // An existing account keeps nothing from the landing-page demo.
      clear()
    } catch (err) {
      setErrors({ form: t(authErrorKey(err, "error.credentials")) })
      setBusy(false)
    }
  }

  function forgot() {
    // TODO(step 4): no reset endpoint on the server yet (API-NEEDS "Request password
    // reset"). The answer is the one the server will give, whether or not the account exists.
    if (!isEmail(email.trim())) {
      setReset("signin.resetNeedsEmail")
      emailRef.current?.focus()
    } else {
      setReset("signin.resetSent")
    }
  }

  function withGoogle() {
    clear()
    startGoogle()
  }

  return (
    <AuthLayout onBack={() => goBack(ROUTES.home)}>
      <div className="flex flex-col gap-[14px] pt-ar-5">
        <Headline ref={heading} size="auth">
          {t("signin.title")}
        </Headline>
        <p className="text-lead text-ink-muted">{t("signin.sub")}</p>
      </div>
      {arrival && (
        <p role="status" className={cn("text-note font-semibold", arrival === "error.network" ? "text-over-text" : "text-ink")}>
          {t(arrival)}
        </p>
      )}
      <div aria-hidden="true" className="my-ar-2 grid h-[72px] grid-cols-7 items-end gap-[6px]">
        {WEEK.map((h, i) => (
          <span key={i} style={{ height: `${h}%` }} className={cn("rounded-[8px]", i === 3 ? "bg-block-over" : "bg-block-ok")} />
        ))}
        <span className="h-full rounded-[8px] border-2 border-dashed border-edge" />
      </div>

      <form noValidate onSubmit={submit} className="flex flex-col gap-ar-3">
        <Field
          ref={emailRef}
          label={t("form.email")}
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={(e) => {
            setEmail(e.target.value)
            setErrors({})
          }}
        />
        <PasswordField
          ref={passwordRef}
          label={t("form.password")}
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={(e) => {
            setPassword(e.target.value)
            setErrors({})
          }}
        />
        {errors.form && (
          <p role="alert" className="text-note font-semibold text-over-text">
            {errors.form}
          </p>
        )}
        <PrimaryButton type="submit" busy={busy}>
          {t("signin.submit")}
        </PrimaryButton>
      </form>
      <div className="flex flex-wrap justify-between gap-x-ar-3">
        <LinkButton onClick={forgot}>{t("signin.forgot")}</LinkButton>
        <LinkButton onClick={() => navigate(ROUTES.signup)}>{t("signin.create")}</LinkButton>
      </div>
      <p role="status" className="text-note font-semibold empty:hidden">
        {reset ? t(reset) : ""}
      </p>
      {(google || APPLE_AVAILABLE) && (
        <div className="mt-auto flex flex-col gap-ar-2 pt-ar-4">
          {google && <OutlineButton onClick={withGoogle}>{t("form.google")}</OutlineButton>}
          {APPLE_AVAILABLE && <OutlineButton>{t("form.apple")}</OutlineButton>}
        </div>
      )}
    </AuthLayout>
  )
}
