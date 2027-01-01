import { useRef, useState, type FormEvent } from "react"
import { signupError, splitStatus } from "@/domain"
import { useAuth } from "@/auth/AuthContext"
import { goBack, ROUTES, navigate } from "@/lib/route"
import { cn } from "@/lib/utils"
import { useI18n } from "./i18n"
import { usePlan } from "./PlanProvider"
import { JOB_FILL } from "./jobs"
import {
  AuthLayout,
  CountUp,
  Field,
  Headline,
  LinkButton,
  OutlineButton,
  PasswordField,
  PrimaryButton,
  
} from "./parts"
import { usePage } from "./hooks"
import { allocationParts, netOf } from "./plan"
import { APPLE_AVAILABLE, authErrorKey, displayNameFrom, startGoogle, useGoogleAvailable } from "./auth"

/** Sign up, with the plan made on the landing page above the form (PUBLIC-PAGES §5). */
export default function SignupPage() {
  const { t, num, lei: leiLabel } = useI18n()
  const { plan, update } = usePlan()
  const { register } = useAuth()
  const heading = useRef<HTMLHeadingElement>(null)
  usePage("signup.title", heading)
  const google = useGoogleAvailable()

  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)

  const net = netOf(plan)
  const { used, left, over } = splitStatus(net, plan.split)
  const planLine =
    used === 0
      ? t("signup.nothingSplit")
      : over
        ? t("signup.planOver", { savingsLei: leiLabel(plan.split.savings), overLei: leiLabel(left) })
        : t("signup.planLeft", { savingsLei: leiLabel(plan.split.savings), leftLei: leiLabel(left) })
  const barLabel = t("split.gridLabel", {
    used: num(used),
    netLei: leiLabel(net),
    home: num(plan.split.home),
    food: num(plan.split.food),
    transport: num(plan.split.transport),
    fun: num(plan.split.fun),
    savings: num(plan.split.savings),
  })

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const address = email.trim()
    const problem = signupError(address, password)
    if (problem === "error.email") {
      setErrors({ email: t(problem) })
      emailRef.current?.focus()
      return
    }
    if (problem) {
      setErrors({ password: t(problem) })
      passwordRef.current?.focus()
      return
    }
    setErrors({})
    setBusy(true)
    // Set before the session arrives, so the app routes a brand-new account to the code.
    update((p) => ({ ...p, stage: "verify" }))
    try {
      await register(address, password, displayNameFrom(address))
    } catch (err) {
      update((p) => ({ ...p, stage: null }))
      setErrors({ form: t(authErrorKey(err, null)) })
      setBusy(false)
    }
  }

  function withGoogle() {
    // A new account goes on to first-day setup when it comes back.
    update((p) => ({ ...p, stage: "setup" }))
    startGoogle()
  }

  return (
    <AuthLayout onBack={() => goBack(ROUTES.home)}>
      <Headline ref={heading}>{t("signup.title")}</Headline>
      <div className="flex flex-col gap-ar-2 rounded-card bg-card px-ar-4 py-[14px]">
        <div className="flex flex-wrap items-baseline justify-between gap-ar-3">
          <span>{t("signup.takeHome")}</span>
          <b className="whitespace-nowrap font-display text-plan-figure tabular-nums">
            <CountUp value={net} format={num} />
            <span className="ml-ar-1 text-unit-input text-ink-muted">{t("common.lei")}</span>
          </b>
        </div>
        <div role="img" aria-label={barLabel} className="flex h-[22px] gap-[3px] overflow-hidden rounded-bar">
          {allocationParts(net, plan.split).map((part) => (
            <span
              key={part.key}
              style={{ width: part.width }}
              className={cn("pub-width block min-w-0", part.key === "rest" ? "ar-stripes" : JOB_FILL[part.key])}
            />
          ))}
        </div>
        <p className="text-note text-ink-muted">{planLine}</p>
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
          hint={t("form.passwordHint")}
          autoComplete="new-password"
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
          {t("signup.submit")}
        </PrimaryButton>
        {/* TODO(decision) OPEN-QUESTIONS P5: the terms and privacy line goes here, once the
            owner supplies the texts and legal has checked the wording. */}
      </form>

      {(google || APPLE_AVAILABLE) && (
        <>
          <div className="flex items-center gap-ar-3 text-caption text-ink-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
            {t("common.or")}
          </div>
          {google && <OutlineButton onClick={withGoogle}>{t("form.google")}</OutlineButton>}
          {APPLE_AVAILABLE && <OutlineButton>{t("form.apple")}</OutlineButton>}
        </>
      )}
      <LinkButton className="self-center" onClick={() => navigate(ROUTES.signin)}>
        {t("signup.haveAccount")}
      </LinkButton>
    </AuthLayout>
  )
}
