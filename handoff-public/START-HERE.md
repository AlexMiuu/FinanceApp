# Argali: landing page, sign up and sign in

Only the new public pages. It sits next to the first handoff and replaces none of it.

## Put it in the repo

1. Unzip into the root of the frontend repo and rename the folder to `handoff-public/`, next to `handoff/`.
2. Add `@handoff-public/CLAUDE.md` to the root `CLAUDE.md`, below the line you already have.
3. Paste:

> Read handoff-public/START-HERE.md, then handoff-public/docs/PUBLIC-PAGES.md and OPEN-QUESTIONS.md. Inspect this repo, including what is already built from handoff/, and tell me how you will handle routing and the signed-out state. Then do step 1 of handoff-public/docs/BUILD-PLAN.md and stop for my review.

## What is inside

| Path | What it is |
| --- | --- |
| `docs/PUBLIC-PAGES.md` | Landing page, sign up, sign in, code check and first day. |
| `docs/BUILD-PLAN.md` | Four ordered steps, each with a check. |
| `docs/OPEN-QUESTIONS.md` | Ten open decisions, each with a default. |
| `docs/API-NEEDS.md` | What the backend has to provide. |
| `design/screens/public/` | 63 screenshots: phone and desktop, Romanian and English. |
| `design/reference/public/` | The prototype's markup, logic, styles and motion, read-only. |
| `design/assets/public/ridge.svg` | The background on the sign-up and sign-in screens. |
| `design/tokens.additions.json` | Two colours, one font and thirteen text styles. |
| `starter/src/domain/` | Salary tax and the sign-up plan, with tests. |
| `starter/src/i18n/` | All copy in Romanian and English, and the plural helper, with tests. |
| `starter/src/styles/` | The new tokens as CSS and a small Tailwind preset. |

## What it touches in your app

The router (signed-out routes), global CSS (one import), the Tailwind config (one preset), the domain `index.ts` (two lines) and fonts (Zilla Slab). First-day setup writes through your existing daily limit, account balance and category limits.
