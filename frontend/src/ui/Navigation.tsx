import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { ActivityIcon, GoalsIcon, HomeIcon, InsightsIcon, PlusIcon, ProfileIcon, SharedIcon, Wordmark } from "./icons"
import { ROUTES } from "@/lib/route"

/**
 * Navigation is the floating pill on phone and tablet, and a sidebar from
 * 1024px. Shared and Profile are not tabs: they open from the avatar menu on
 * Home, and from the Shared card.
 *
 * The plus opens Add expense over whatever screen the user is on; it never
 * navigates, and closing Add returns them to where they were.
 */

export type NavKey = "home" | "activity" | "insights" | "goals"

const TABS: Array<{ key: NavKey; label: string; path: string; Icon: typeof HomeIcon }> = [
  { key: "home", label: "Home", path: ROUTES.home, Icon: HomeIcon },
  { key: "activity", label: "Activity", path: ROUTES.activity, Icon: ActivityIcon },
  { key: "insights", label: "Insights", path: ROUTES.insights, Icon: InsightsIcon },
  { key: "goals", label: "Goals", path: ROUTES.goals, Icon: GoalsIcon },
]

/** True while the user is scrolling down and not near the top. */
function useScrollingDown(): boolean {
  const [down, setDown] = useState(false)

  useEffect(() => {
    let last = window.scrollY
    let frame: number | null = null
    const onScroll = () => {
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        frame = null
        const y = window.scrollY
        // A 6px dead zone: a thumb resting on the page should not flutter the pill.
        if (Math.abs(y - last) > 6) {
          setDown(y > last && y > 48)
          last = y
        }
      })
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [])

  return down
}

export function FloatingNav({
  current,
  onNavigate,
  onAdd,
}: {
  current: NavKey | null
  onNavigate: (path: string) => void
  onAdd: () => void
}) {
  const collapsed = useScrollingDown()

  return (
    <nav
      aria-label="Navigation"
      className="fixed inset-x-0 bottom-ar-4 z-30 flex justify-center px-ar-4 desktop:hidden"
    >
      <ul className="flex items-center gap-ar-1 rounded-pill bg-nav-glass p-ar-1 shadow-nav backdrop-blur-[16px]">
        {TABS.slice(0, 2).map((t) => (
          <NavItem
            key={t.key}
            tabKey={t.key}
            label={t.label}
            path={t.path}
            Icon={t.Icon}
            collapsed={collapsed}
            current={current}
            onNavigate={onNavigate}
          />
        ))}
        <li>
          <button
            type="button"
            onClick={onAdd}
            aria-label="Add expense"
            className="grid size-cta place-items-center rounded-pill bg-block-ok text-on-block focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <PlusIcon />
          </button>
        </li>
        {TABS.slice(2).map((t) => (
          <NavItem
            key={t.key}
            tabKey={t.key}
            label={t.label}
            path={t.path}
            Icon={t.Icon}
            collapsed={collapsed}
            current={current}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </nav>
  )
}

function NavItem({
  tabKey,
  label,
  path,
  Icon,
  current,
  collapsed,
  onNavigate,
}: {
  tabKey: NavKey
  label: string
  path: string
  Icon: typeof HomeIcon
  current: NavKey | null
  collapsed: boolean
  onNavigate: (path: string) => void
}) {
  const on = tabKey === current
  return (
    <li>
      <button
        type="button"
        onClick={() => onNavigate(path)}
        aria-current={on ? "page" : undefined}
        aria-label={collapsed ? label : undefined}
        className={cn(
          "flex min-h-target flex-col items-center justify-center gap-[2px] rounded-pill text-caption",
          "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink",
          collapsed ? "h-[50px] w-[50px]" : "min-h-[56px] w-[max(68px,4.9em)] max-w-[18vw]",
          on ? "bg-tint font-bold text-ink" : "text-ink-muted"
        )}
      >
        <Icon size={24} />
        {!collapsed && <span>{label}</span>}
      </button>
    </li>
  )
}

/** From 1024px the pill is replaced by a sidebar that also carries Shared and Profile. */
export function Sidebar({
  currentPath,
  onNavigate,
  onAdd,
  onImport,
  userName,
}: {
  currentPath: string
  onNavigate: (path: string) => void
  onAdd: () => void
  onImport: () => void
  userName: string
}) {
  const items = [
    ...TABS.map((t) => ({ label: t.label, path: t.path, Icon: t.Icon })),
    { label: "Shared", path: ROUTES.shared, Icon: SharedIcon },
    { label: "Profile", path: ROUTES.profile, Icon: ProfileIcon },
  ]

  return (
    <nav
      aria-label="Navigation"
      className="fixed inset-y-0 left-0 hidden w-sidebar flex-col gap-ar-6 overflow-y-auto border-r border-line bg-page px-ar-4 py-ar-6 desktop:flex"
    >
      <Wordmark className="text-ink" />
      <ul className="flex flex-col gap-ar-1">
        {items.map((item) => {
          const on = item.path === currentPath
          return (
            <li key={item.path}>
              <button
                type="button"
                onClick={() => onNavigate(item.path)}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex h-[48px] w-full items-center gap-ar-3 rounded-pill px-ar-4 text-label transition-colors",
                  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  on ? "bg-ink font-bold text-page" : "text-ink-muted hover:bg-tint hover:text-ink"
                )}
              >
                <item.Icon size={24} />
                {item.label}
              </button>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-col gap-ar-2">
        <button
          type="button"
          onClick={onAdd}
          className="min-h-cta rounded-pill bg-block-ok px-ar-4 text-button text-on-block focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Add expense
        </button>
        <button
          type="button"
          onClick={onImport}
          className="min-h-field rounded-pill border-[1.5px] border-edge px-ar-4 text-button text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Import expenses
        </button>
      </div>
      <p className="mt-auto truncate text-note text-ink-muted">{userName}</p>
    </nav>
  )
}
