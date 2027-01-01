import { useRef, useState, type FormEvent } from "react"
import { setupError, suggestedDailyLimit, type Bani } from "@/domain"
import type { FirstDay } from "@/app/firstDay"
import { cn } from "@/lib/utils"
import { useI18n, type CopyKey } from "./i18n"
import { usePlan } from "./PlanProvider"
import { AuthLayout, Field, FieldError, FOCUS, Headline, PrimaryButton, Segmented, StepButton } from "./parts"
import { usePage } from "./hooks"
import { digits, fieldValue, firstDayFrom, limitReason, netOf, stepLimit, typedLei, typedLimit } from "./plan"

/**
 * OPEN-QUESTIONS P2: challenges are not specified for the app yet, so the first-day
 * challenge card stays behind this flag, off, until they are.
 */
const FIRST_DAY_CHALLENGE = false

const GOAL_COPY: Record<string, CopyKey> = {
  holiday: "goals.holiday",
  cushion: "goals.cushion",
  coat: "goals.coat",
  own: "goals.own",
}

const RULE_COPY: CopyKey[] = ["challenge.noDelivery", "challenge.noTaxis", "challenge.cook", "challenge.setupCap"]

/**
 * First day (PUBLIC-PAGES §8): the daily limit, the bank balance, and optionally
 * the challenge. No back arrow; the route stays until setup is finished (P3).
 */
export default function SetupPage({ onFinish }: { onFinish: (firstDay: FirstDay) => void }) {
  const { t, num, lei: leiLabel } = useI18n()
  const { plan } = usePlan()
  const heading = useRef<HTMLHeadingElement>(null)
  usePage("setup.title", heading)

  const net = netOf(plan)
  const [limit, setLimit] = useState<Bani>(() => suggestedDailyLimit(net, plan.split))
  const [bank, setBank] = useState(() => (net > 0 ? fieldValue(net) : ""))
  const [startRule, setStartRule] = useState(true)
  const [errors, setErrors] = useState<{ limit?: string; bank?: string }>({})
  const limitRef = useRef<HTMLInputElement>(null)
  const bankRef = useRef<HTMLInputElement>(null)

  const reason = limitReason(net, plan.split)
  const why =
    reason === "plan"
      ? t("setup.whyPlan", { net: num(net), home: num(plan.split.home), savings: num(plan.split.savings) })
      : reason === "noSplit"
        ? t("setup.whyNoSplit", { netLei: leiLabel(net) })
        : t("setup.whyNoSalary")

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const problem = setupError(limit, bank)
    if (problem === "error.limit") {
      setErrors({ limit: t(problem) })
      limitRef.current?.focus()
      return
    }
    if (problem) {
      setErrors({ bank: t(problem) })
      bankRef.current?.focus()
      return
    }
    // TODO(decision) P2: when challenges exist, `startRule` and `plan.rule` go with this.
    void startRule
    onFinish(firstDayFrom(plan, limit, typedLei(bank), t("goals.ownFallback"), t(GOAL_COPY[plan.goal])))
  }

  const card = "flex flex-col gap-[14px] rounded-card bg-card px-ar-4 py-[18px]"
  const limitErrorId = "setup-limit-error"

  return (
    <AuthLayout>
      <Headline ref={heading}>{t("setup.title")}</Headline>
      <form noValidate onSubmit={submit} className="flex flex-col gap-[14px]">
        <div className={card}>
          <h2 className="font-slab text-card-title">{t("setup.limit")}</h2>
          <div className="flex items-center gap-ar-3">
            <StepButton large direction={-1} label={t("setup.less")} onClick={() => setLimit((l) => stepLimit(l, -1))} />
            <label className="flex min-w-0 flex-1 flex-col items-center">
              <input
                ref={limitRef}
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                aria-label={t("setup.limitLabel")}
                aria-invalid={errors.limit ? true : undefined}
                aria-describedby={errors.limit ? limitErrorId : undefined}
                value={limit ? fieldValue(limit) : ""}
                onChange={(e) => {
                  setLimit(typedLimit(digits(e.target.value, 4)))
                  setErrors({})
                }}
                className={cn(
                  "w-full min-w-0 border-b-2 border-edge bg-transparent text-center font-display text-calc-input text-ink tabular-nums",
                  FOCUS
                )}
              />
              <span aria-hidden="true" className="text-note text-ink-muted">
                {t("setup.perDay")}
              </span>
            </label>
            <StepButton large direction={1} label={t("setup.more")} onClick={() => setLimit((l) => stepLimit(l, 1))} />
          </div>
          {errors.limit && <FieldError id={limitErrorId}>{errors.limit}</FieldError>}
          <p className="text-note text-ink-muted">{why}</p>
          <p className="text-note text-ink-muted">{t("setup.weekly")}</p>
        </div>

        <div className={card}>
          <Field
            ref={bankRef}
            label={t("setup.bank")}
            inputMode="numeric"
            autoComplete="off"
            maxLength={7}
            value={bank}
            error={errors.bank}
            onChange={(e) => {
              setBank(digits(e.target.value, 7))
              setErrors({})
            }}
          />
          <p className="text-note text-ink-muted">{t("setup.bankNote")}</p>
        </div>

        {FIRST_DAY_CHALLENGE && (
          <div className={card}>
            <h2 className="font-slab text-card-title">{t(RULE_COPY[plan.rule])}</h2>
            <Segmented
              label={t("setup.firstChallenge")}
              options={[
                { label: t("setup.start"), pressed: startRule, onClick: () => setStartRule(true) },
                { label: t("setup.notNow"), pressed: !startRule, onClick: () => setStartRule(false) },
              ]}
            />
          </div>
        )}

        <PrimaryButton type="submit">{t("setup.open")}</PrimaryButton>
      </form>
    </AuthLayout>
  )
}
