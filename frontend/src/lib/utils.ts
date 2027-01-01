import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/**
 * tailwind-merge only knows Tailwind's own scales. Without being told about the
 * design system's, it reads `text-body` as a colour and silently drops it when a
 * colour such as `text-ink` follows, and it cannot tell that `px-ar-2` replaces
 * `px-ar-6`. Keep these lists in step with styles/argali-theme.css; a test checks.
 */
export const TYPE_STYLES = [
  "hero-number",
  "hero-number-desktop",
  "week-number",
  "amount-input",
  "amount-row",
  "day-number",
  "wordmark",
  "amount-card",
  "heading",
  "empty-heading",
  "label",
  "body",
  "body-strong",
  "button",
  "note",
  "caption",
  "overline",
  "hero-fluid",
  "week-fluid",
  "amount-owes",
  "amount-page",
  "amount-step",
  "unit-hero",
  "amount-focus",
  "unit",
  "unit-input",
  // styles/argali-public.css
  "landing-title",
  "landing-title-wide",
  "auth-title",
  "section-title",
  "section-title-wide",
  "card-title",
  "tile-title",
  "calc-input",
  "calc-result",
  "split-status",
  "code-input",
  "lead",
  "lead-wide",
  "plan-figure",
]

export const SPACING_NAMES = [
  "ar-1",
  "ar-2",
  "ar-3",
  "ar-4",
  "ar-5",
  "ar-6",
  "ar-7",
  "ar-8",
  "ar-9",
  "target",
  "field",
  "cta",
  "row",
  "sidebar",
  "panel",
]

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: SPACING_NAMES,
      radius: ["card", "sheet", "toast", "control", "bar", "pill"],
    },
    classGroups: {
      "font-size": [{ text: TYPE_STYLES }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
