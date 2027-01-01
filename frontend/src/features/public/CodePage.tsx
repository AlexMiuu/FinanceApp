import { useRef, useState, type FormEvent } from "react"
import { codeError } from "@/domain"
import { useAuth } from "@/auth/AuthContext"
import { useI18n } from "./i18n"
import { usePlan } from "./PlanProvider"
import { AuthLayout, Field, Headline, LinkButton, PrimaryButton } from "./parts"
import { usePage } from "./hooks"
import { digits } from "./plan"

/**
 * The 6-digit code after email sign-up (PUBLIC-PAGES §7).
 *
 * TODO(step 4): MOCK. The user service creates the account on register and sends no
 * code, so any 6 digits are accepted here. The server must check the code, with a
 * short expiry and limited attempts, and "Send it again" needs a cooldown
 * (API-NEEDS "Verify code", "Resend code").
 *
 * No back arrow: the account already exists by this point, the same reasoning as
 * OPEN-QUESTIONS P3 for first day. The design goes back to sign up; that becomes
 * possible once the server creates the account only after the code is confirmed.
 */
export default function CodePage() {
  const { t } = useI18n()
  const { update } = usePlan()
  const { user } = useAuth()
  const heading = useRef<HTMLHeadingElement>(null)
  usePage("code.title", heading)

  const input = useRef<HTMLInputElement>(null)
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [resent, setResent] = useState(false)

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const problem = codeError(code)
    if (problem) {
      setError(t(problem))
      input.current?.focus()
      return
    }
    update((p) => ({ ...p, stage: "setup" }))
  }

  return (
    <AuthLayout>
      <div className="flex flex-col gap-[14px] pt-[28px]">
        <Headline ref={heading} size="auth">
          {t("code.title")}
        </Headline>
        <p className="text-lead text-ink-muted">
          {user?.email ? t("code.sentTo", { email: user.email }) : t("code.sent")}
        </p>
      </div>
      <form noValidate onSubmit={submit} className="flex flex-col gap-[14px]">
        <Field
          ref={input}
          label={t("code.label")}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          error={error}
          onChange={(e) => {
            setCode(digits(e.target.value, 6))
            setError(null)
          }}
          className="min-h-[72px] text-center font-display text-code-input font-extrabold tabular-nums"
        />
        <PrimaryButton type="submit">{t("code.confirm")}</PrimaryButton>
      </form>
      <LinkButton className="self-center" onClick={() => setResent(true)}>
        {t("code.resend")}
      </LinkButton>
      <p role="status" className="text-center text-note text-ink-muted empty:hidden">
        {resent ? t("code.resent") : ""}
      </p>
    </AuthLayout>
  )
}
