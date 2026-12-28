# Argali frontend: handoff rules for Claude Code

Argali is a personal-finance web app for people in Romania. Its one job: say at a glance how many lei the user can still spend today, and make the next step (add an expense, import a bank statement, share a cost with a partner) take two taps. **Mobile web is the product; desktop is a variant of the same system.** There is no native app.

This folder is the design handoff. It lives in the repo as `handoff/`. Import it from the repo's root `CLAUDE.md` with the line `@handoff/CLAUDE.md`.

## Read in this order

1. `handoff/docs/SPEC.md` — principles, stack, domain rules, global behaviour, copy.
2. `handoff/docs/SCREENS.md` — every screen: layout, data, interactions, states, acceptance checks. Reference images are in `handoff/design/screens/`.
3. `handoff/docs/BUILD-PLAN.md` — the order to build in, with a check at the end of each step.
4. `handoff/docs/OPEN-QUESTIONS.md` — decisions the design has not made. Do not guess these silently; implement the stated default and leave a `TODO(decision)` comment.
5. `handoff/docs/API-NEEDS.md` — what the screens need from the backend.

## Before writing any code

- Inspect the repo. The stack is expected to be React + TypeScript + Tailwind (the existing Argali frontend). Use the repo's own router, state, data-fetching, test and lint setup. Do not change the stack to suit this handoff. Backend is Java 21 / Spring Boot 3 microservices; read its OpenAPI or controllers before inventing endpoints.
- Run the repo's install, typecheck, lint and test commands once so you know the baseline.
- `handoff/starter/` holds code to copy into the app: design tokens as CSS variables, a Tailwind preset, and a tested domain module. Copy it first (BUILD-PLAN step 1), then build on it.

## Hard rules

1. **Numbers come from the domain module** (`src/domain`, from `handoff/starter/src/domain`). Components never compute left-today, week pot, ghost balance, settlement or projections themselves. Money is integer bani; never add floats.
2. **No hex colours, no pixel font sizes, no ad-hoc spacing in components.** Use the tokens (`bg-page`, `text-ink`, `bg-block-ok`, `rounded-card`, `text-hero-number`…). Theme is `data-theme="dark|light"` on `<html>`; dark is the default. Do not use Tailwind's `dark:` variant.
3. **Colour encodes status.** Blue block = on track, orange block = over the limit. The primary button is always blue. Text on a colour block is white (`text-on-block`), never black.
4. **Copy is part of the design.** Use the exact strings in SPEC.md and the screenshots: sentence case, plain words, no emoji, no exclamation marks. "Shared", never "Household". Keep the term "ghost balance" and its label "Not your money". Do not translate or "improve" copy without asking.
5. **Accessibility floor, on every screen:** text 14px or larger (scales with the user's text-size setting), 4.5:1 contrast for text, 3:1 for control borders, tap targets at least 44×44px, every icon-only control has an accessible name, a visible 3px focus ring (white on colour blocks), status never by colour alone, `prefers-reduced-motion` respected.
6. **Undo, not confirm.** Anything that changes money, sharing or the limit applies immediately and ends in a toast with Undo (8 seconds). No "are you sure" dialogs. The one exception is deleting the account/data in Profile.
7. **One number, one action per screen.** Do not add widgets, quick-expense chips, or a log of today's expenses to Home.
8. **The daily limit changes only on the next Monday, once a week.** Never write "now" next to a limit change.
9. **Do not store or log secrets.** Bank statements are parsed for the import review; nothing is saved until the user confirms the list.

## How to verify a screen

- Compare against its images in `handoff/design/screens/phone/` at 390×844, dark and light (Playwright screenshot with the seed data from `src/domain/fixtures/november.ts`; today is Sat 14 Nov 2026).
- The numbers on the screen must match the golden numbers in `SCREENS.md` for that screen.
- Run axe on the screen in both themes; no serious or critical violations.
- Tab through the screen; every control is reachable, in reading order, with a visible focus ring.
- `npm test` (domain tests) stays green.

## Do not

- Do not copy `design/behaviour/v13-logic.js` into the app. It is the prototype's logic, kept only so you can look up exact behaviour. The domain module replaces it.
- Do not use the images as pixel templates for Activity, Insights, Goals and Profile in **light** theme: those four screens in the prototype still use an older warm palette. Their layout and copy are right; their colours must come from the tokens (see OPEN-QUESTIONS #8).
- Do not build the desktop layout before the phone screens pass. It is specified in `docs/design-system/Desktop.md` and is a proposal, not something that exists in the prototype.
