// Argali public pages: additions to the Argali preset you already use (Tailwind v3).
// Add it after the first one:
//   presets: [require('./src/styles/tailwind.preset'), require('./src/styles/tailwind.public')]
import type { Config } from 'tailwindcss';

const preset: Partial<Config> = {
  // Keeps Tailwind's defaults from being applied again, which would reset the tablet and desktop breakpoints.
  presets: [],
  theme: {
    extend: {
      "colors": {
        "job-home": "var(--job-home)",
        "on-block-ink": "var(--on-block-ink)"
      },
      "fontFamily": {
        "slab": "var(--font-slab)"
      },
      "fontSize": {
        "landing-title": [
          "calc(46px * var(--ts))",
          {
            "lineHeight": "1.04",
            "fontWeight": "700",
            "letterSpacing": "-0.01em"
          }
        ],
        "landing-title-wide": [
          "calc(68px * var(--ts))",
          {
            "lineHeight": "1.04",
            "fontWeight": "700",
            "letterSpacing": "-0.01em"
          }
        ],
        "auth-title": [
          "calc(40px * var(--ts))",
          {
            "lineHeight": "1.08",
            "fontWeight": "700",
            "letterSpacing": "-0.01em"
          }
        ],
        "section-title": [
          "calc(30px * var(--ts))",
          {
            "lineHeight": "1.12",
            "fontWeight": "700",
            "letterSpacing": "-0.01em"
          }
        ],
        "section-title-wide": [
          "calc(40px * var(--ts))",
          {
            "lineHeight": "1.12",
            "fontWeight": "700",
            "letterSpacing": "-0.01em"
          }
        ],
        "card-title": [
          "calc(21px * var(--ts))",
          {
            "lineHeight": "1.2",
            "fontWeight": "600"
          }
        ],
        "tile-title": [
          "calc(19px * var(--ts))",
          {
            "lineHeight": "1.15",
            "fontWeight": "700"
          }
        ],
        "calc-input": [
          "calc(64px * var(--ts))",
          {
            "lineHeight": "1",
            "fontWeight": "800"
          }
        ],
        "calc-result": [
          "calc(56px * var(--ts))",
          {
            "lineHeight": "1",
            "fontWeight": "800"
          }
        ],
        "split-status": [
          "calc(72px * var(--ts))",
          {
            "lineHeight": "0.95",
            "fontWeight": "800"
          }
        ],
        "code-input": [
          "calc(40px * var(--ts))",
          {
            "lineHeight": "1",
            "fontWeight": "800",
            "letterSpacing": "0.35em"
          }
        ],
        "lead": [
          "calc(17px * var(--ts))",
          {
            "lineHeight": "1.4",
            "fontWeight": "400"
          }
        ],
        "lead-wide": [
          "calc(19px * var(--ts))",
          {
            "lineHeight": "1.4",
            "fontWeight": "400"
          }
        ]
      }
    },
  },
};

export default preset;
