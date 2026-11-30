# Build plan

Ten steps. Do one at a time, run its check, and stop for review before the next. Each step lists the Claude Code prompt to use. Keep commits small and one per step.

## Step 1. Foundations: tokens, preset, domain, tests

**Prompt:** "Do BUILD-PLAN step 1. Inspect the repo, then copy handoff/starter into it as described."

- Copy `starter/src/styles/*` and `starter/src/domain/*` into the app's `src/` (adapt paths to the repo). Import `tokens.css` once at the app root. Add the preset to the Tailwind config: `presets: [require('./src/styles/tailwind.preset')]` (or the ESM equivalent). Add the fonts (Big Shoulders Display 700/800/900, Geist 400–700).
- Add Vitest if the repo has no test runner. Make `npm test` run the domain tests.
- Theme switch: a `ThemeProvider` that sets `data-theme` on `<html>`, default dark, persisted. Text-size provider that sets `--ts`.
- **Check:** typecheck passes under `strict`; 17 domain tests pass; a throwaway page shows a `bg-block-ok text-on-block rounded-card` box with `text-hero-number font-display` "148" in both themes.

## Step 2. UI kit

**Prompt:** "Do BUILD-PLAN step 2. Build the ui/ components from docs/design-system/components and design/reference/previews, using Tailwind tokens."

Components: `Button` (primary blue, outline, ghost; 44px min), `Chip` / `Segment`, `Field` (label, input, error), `Card`, `ColourBlock` (ok / over / shared), `StatusPill`, `Toast` (8s, Undo), `Sheet` (focus trap, Escape, Back), `FloatingNav`, `Avatar`, `ProgressBar`, `GhostBar`, `Icon` set. Use `design/reference/components.css` for exact pixel values; do not copy its `ar-*` classes into the app, translate them to Tailwind.
- A Storybook page (or a simple `/kit` route) renders each component, both themes, text size 1.3.
- **Check:** each component matches its preview in `design/reference/previews/*.html` (open both side by side); axe clean in both themes; every control ≥ 44px.

## Step 3. App shell and routing

- Router with the six routes, floating nav (collapses on scroll), avatar menu, header variants, history handling for overlays, focus return, toast host with Undo, theme and text size from Profile state.
- **Check:** navigation works by touch, keyboard and browser Back; the nav collapses and expands; skip link and landmarks present.

## Step 4. Home

- Colour block with number roll, week card with Focus view, account, ghost, Shared card (all five sharing states), goal card, first-run balance question. Data from a mock API seeded with the November fixture.
- **Check:** `01-home`, `01b-home-cards`, `12`…`15` match at 390×844, dark and light; golden numbers exact; over-limit state (`17`) turns orange; week chart fully visible above the fold; reduced motion respected.

## Step 5. Add expense

- Overlay with amount, name, suggested category, split, again chips, day and repeat, hint, primary button, income mode. Submit applies immediately with Undo.
- **Check:** `04`, `05`, `16` match; two-tap add works; hint text for under, over and past day; Escape/Back close; focus returns.

## Step 6. Import

- Pick, review (tick, category picker, flags, effect line), confirm with group Undo; Activity banner.
- **Check:** `06`, `07` match with the sample statement; 6 rows ticked, 477,73 lei; wrong file type message.

## Step 7. Shared

- Page for all states, settle with Undo, Add with split on, Home pill flip with flap and shared week view (gate on OPEN-QUESTIONS #1).
- **Check:** `03`, `18`…`21` match; owes 138; flip animation timing 500/380/480/45ms; instant under reduced motion.

## Step 8. Activity, Insights, Goals, Profile

- Activity (day groups, search, Filter sheet, row expand, Undo on delete, import banner); Insights (period segment, cumulative chart with scrub and keyboard, month bars, categories with limit editing); Goals (schedule limit, good weeks, targets); Profile (theme, text size, motion, reminder, export, delete).
- **Check:** `08`…`11` match in layout and copy (dark); colours from tokens in light; scrubbing by touch and arrow keys; limit change shows "From Mon 16 Nov" and never "now".

## Step 9. Real API

- Replace the mock implementations behind the client interfaces with the real services (read API-NEEDS.md; list gaps for the backend owner). Keep the mock for tests and Storybook.
- **Check:** end-to-end test of add, undo, import, settle, schedule limit against a test backend; no amounts in logs.

## Step 10. Desktop and polish

- Tablet column and desktop layout from `docs/design-system/Desktop.md`; keyboard shortcuts; Lighthouse; screenshot tests for every screen in both themes at 390×844, 560×900 and 1280×800.
- **Check:** `design/screens/desktop-proposal/*` matched; N opens Add; arrow keys on the week chart; all accessibility checks from `CLAUDE.md`.
