import { formatLeiWhole } from "@/domain"
import type { Bani } from "@/domain"

/**
 * The ghost bar: a solid `ink` stretch for the money that is really in the
 * account, then a dashed, hatched `ghost` stretch for what slipped away on days
 * over the limit. The legend names both, so the two are never told apart by
 * colour alone.
 *
 * It must never read as a balance the user can spend, which is why the real money
 * is the solid part and the ghost is the one drawn as an outline.
 */
export function GhostBar({ account, lost }: { account: Bani; lost: Bani }) {
  const total = account + lost
  const accountPct = total > 0 ? Math.max(0, (account / total) * 100) : 100

  return (
    <div>
      <div className="flex h-[34px] w-full overflow-hidden rounded-bar" aria-hidden="true">
        <div className="h-full bg-ink" style={{ width: `${accountPct}%` }} />
        {lost > 0 && (
          <div
            className="h-full flex-1 rounded-r-bar border-2 border-l-0 border-dashed border-ghost"
            style={{
              backgroundImage: "repeating-linear-gradient(135deg, var(--ar-line) 0 2px, transparent 2px 8px)",
            }}
          />
        )}
      </div>
      <dl className="mt-ar-3 flex items-start justify-between gap-ar-4">
        <div>
          <dt className="flex items-center gap-ar-2 text-body-strong text-ink">
            <span aria-hidden="true" className="size-[12px] flex-none rounded-[3px] bg-ink" />
            In account
          </dt>
          <dd className="text-note text-ink tabular-nums">{formatLeiWhole(account)}</dd>
        </div>
        <div className="text-right">
          <dt className="flex items-center justify-end gap-ar-2 text-body-strong text-ink">
            <span aria-hidden="true" className="size-[12px] flex-none rounded-[3px] border-2 border-dashed border-ghost" />
            Slipped away
          </dt>
          <dd className="text-note text-ghost tabular-nums">{formatLeiWhole(lost)}</dd>
        </div>
      </dl>
    </div>
  )
}
