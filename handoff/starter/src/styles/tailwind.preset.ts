// Argali Tailwind preset (Tailwind v3). Generated from design/tokens.json.
// Use in tailwind.config.ts:  presets: [require('./src/styles/tailwind.preset')]
// Colours are CSS variables, so the dark/light switch is data-theme on <html>, not Tailwind's dark: variant.
// Usage: bg-page text-ink bg-card text-ink-muted border-edge bg-block-ok text-on-block rounded-card rounded-pill
//        text-hero-number font-display text-body font-sans p-ar-4 gap-ar-3 min-h-target
import type { Config } from 'tailwindcss';

const preset: Partial<Config> = {
  theme: {
    screens: { tablet: '640px', desktop: '1024px' },
    extend: {
      colors: {
        "page": "var(--page)",
        "card": "var(--card)",
        "ink": "var(--ink)",
        "ink-muted": "var(--ink-muted)",
        "edge": "var(--edge)",
        "line": "var(--line)",
        "accent": "var(--accent)",
        "accent-over": "var(--accent-over)",
        "over-text": "var(--over-text)",
        "brass": "var(--brass)",
        "ghost": "var(--ghost)",
        "block-ok": "var(--block-ok)",
        "block-over": "var(--block-over)",
        "on-block": "var(--on-block)",
        "block-scrim": "var(--block-scrim)",
        "tint": "var(--tint)",
        "nav-glass": "var(--nav-glass)"
},
      spacing: { ...{
        "ar-1": "var(--space-1)",
        "ar-2": "var(--space-2)",
        "ar-3": "var(--space-3)",
        "ar-4": "var(--space-4)",
        "ar-5": "var(--space-5)",
        "ar-6": "var(--space-6)",
        "ar-7": "var(--space-7)",
        "ar-8": "var(--space-8)",
        "ar-9": "var(--space-9)"
}, target: 'var(--target-min)', field: 'var(--field-h)', cta: 'var(--cta-h)', row: 'var(--row-h)', sidebar: 'var(--sidebar-w)', panel: 'var(--panel-w)' },
      minHeight: { target: 'var(--target-min)', field: 'var(--field-h)', cta: 'var(--cta-h)', row: 'var(--row-h)' },
      minWidth: { target: 'var(--target-min)' },
      maxWidth: { phone: 'var(--col-phone)', tablet: 'var(--col-tablet)', content: 'var(--content-max)' },
      borderRadius: {
        "card": "var(--radius-card)",
        "sheet": "var(--radius-sheet)",
        "toast": "var(--radius-toast)",
        "control": "var(--radius-control)",
        "bar": "var(--radius-bar)",
        "pill": "var(--radius-pill)"
},
      boxShadow: {
        "nav": "var(--shadow-nav)",
        "panel": "var(--shadow-panel)"
},
      fontFamily: { display: 'var(--font-display)', sans: 'var(--font-sans)' },
      fontSize: {
        "hero-number": [
                "calc(168px * var(--ts))",
                {
                        "lineHeight": "0.82",
                        "fontWeight": "800",
                        "letterSpacing": "-0.02em"
                }
        ],
        "hero-number-desktop": [
                "calc(144px * var(--ts))",
                {
                        "lineHeight": "0.82",
                        "fontWeight": "800",
                        "letterSpacing": "-0.02em"
                }
        ],
        "week-number": [
                "calc(48px * var(--ts))",
                {
                        "lineHeight": "1",
                        "fontWeight": "800"
                }
        ],
        "amount-input": [
                "calc(72px * var(--ts))",
                {
                        "lineHeight": "1.05",
                        "fontWeight": "900"
                }
        ],
        "amount-row": [
                "calc(26px * var(--ts))",
                {
                        "lineHeight": "1",
                        "fontWeight": "800"
                }
        ],
        "day-number": [
                "calc(22px * var(--ts))",
                {
                        "lineHeight": "1",
                        "fontWeight": "800"
                }
        ],
        "wordmark": [
                "calc(26px * var(--ts))",
                {
                        "lineHeight": "1",
                        "fontWeight": "800",
                        "letterSpacing": "0.07em"
                }
        ],
        "amount-card": [
                "calc(44px * var(--ts))",
                {
                        "lineHeight": "1",
                        "fontWeight": "800"
                }
        ],
        "heading": [
                "calc(19px * var(--ts))",
                {
                        "lineHeight": "1.3",
                        "fontWeight": "700"
                }
        ],
        "empty-heading": [
                "calc(28px * var(--ts))",
                {
                        "lineHeight": "1.15",
                        "fontWeight": "700"
                }
        ],
        "label": [
                "calc(17px * var(--ts))",
                {
                        "lineHeight": "1.35",
                        "fontWeight": "600"
                }
        ],
        "body": [
                "calc(16px * var(--ts))",
                {
                        "lineHeight": "1.4",
                        "fontWeight": "400"
                }
        ],
        "body-strong": [
                "calc(17px * var(--ts))",
                {
                        "lineHeight": "1.4",
                        "fontWeight": "600"
                }
        ],
        "button": [
                "calc(18px * var(--ts))",
                {
                        "lineHeight": "1.2",
                        "fontWeight": "700"
                }
        ],
        "note": [
                "calc(15px * var(--ts))",
                {
                        "lineHeight": "1.4",
                        "fontWeight": "400"
                }
        ],
        "caption": [
                "calc(14px * var(--ts))",
                {
                        "lineHeight": "1.3",
                        "fontWeight": "400"
                }
        ],
        "overline": [
                "calc(14px * var(--ts))",
                {
                        "lineHeight": "1.2",
                        "fontWeight": "500",
                        "letterSpacing": "0.08em"
                }
        ]
},
    },
  },
};
export default preset;
