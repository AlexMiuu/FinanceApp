# Argali handoff pack

Everything Claude Code needs to build the Argali frontend from the design: a spec, screen-by-screen behaviour, design tokens, a tested domain module, reference screenshots and a build plan.

## Use it in three steps

1. Unzip this folder into the root of the frontend repo so it sits at `handoff/`.
2. Add this line to the repo's root `CLAUDE.md` (create the file if there is none):

   ```
   @handoff/CLAUDE.md
   ```

3. Start Claude Code in the repo and paste:

   > Read handoff/START-HERE.md, then handoff/docs/SPEC.md and handoff/docs/BUILD-PLAN.md. Inspect this repo and tell me in a few lines what stack you found and how you will fit the handoff into it. Then do BUILD-PLAN step 1 (tokens, Tailwind preset, domain module and its tests) and stop for my review.

   After that, continue one step at a time: "Do BUILD-PLAN step 2", and so on. Each step ends with a check you can run yourself.

## What is in the pack

| Path | What it is |
| --- | --- |
| `CLAUDE.md` | The rules Claude Code follows while building (imported into the repo's CLAUDE.md). |
| `docs/SPEC.md` | Product principles, architecture, domain rules and formulas, global behaviour, copy. |
| `docs/SCREENS.md` | Each screen: layout, data, interactions, states, acceptance checks. |
| `docs/BUILD-PLAN.md` | Ten ordered steps, each with a check. |
| `docs/API-NEEDS.md` | The data and operations the screens need from the backend. |
| `docs/OPEN-QUESTIONS.md` | Decisions the design has not made, with the default to build. |
| `docs/design-system/` | Brand and content rules, Desktop and Patterns pages, one guideline per component. |
| `design/tokens.json` | Source of truth for colour (dark and light), type, spacing, radius, shadow, sizes, breakpoints. |
| `design/reference/` | `tokens.css`, `components.css` (the `ar-*` classes with exact pixel values), 14 live component previews (open the `.html` files in a browser), component renders. |
| `design/screens/phone/` | 44 screenshots at 390×844: every screen and state, dark and light. |
| `design/screens/desktop-proposal/` | The proposed desktop layouts (not built in the prototype). |
| `design/assets/logo/` | The mark, in white and ink, with usage notes. |
| `design/behaviour/v13-logic.js` | The prototype's logic, read-only reference for exact behaviour. |
| `starter/src/styles/` | `tokens.css` and `tailwind.preset.ts`, generated from `design/tokens.json`. |
| `starter/src/domain/` | Tested TypeScript for every number on screen, plus the sample month used in the screenshots. |

## Verified before you got it

- The domain module type-checks under `strict` and its 17 tests pass. They assert the numbers printed on the screenshots: 148 left today, 1 282 left this week, ghost balance 5 043 with 813 slipped away, Mihai owes you 138, on pace for 8 548 lei, import effect of 87 over and +164 ghost.
- The Tailwind preset generates the expected CSS (`bg-page`, `text-hero-number`, `desktop:flex`, …).
- Nothing in the pack has been run inside your repo. Step 1 of the build plan is where that happens.
