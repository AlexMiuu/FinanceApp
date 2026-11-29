# starter/

Code to copy into the app (BUILD-PLAN step 1). Paths are relative to the app's `src/`.

- `src/styles/tokens.css` — all colour, spacing, radius, size and layout tokens as CSS variables. Dark default, `data-theme="light"` for light. Import once at the root.
- `src/styles/tailwind.preset.ts` — Tailwind v3 preset that maps the tokens to utilities (`bg-page`, `text-ink`, `rounded-card`, `text-hero-number`, `p-ar-4`, `min-h-target`, `desktop:`…).
- `src/domain/` — pure TypeScript for every number on screen. `money.ts` formatting and keypad, `calendar.ts` Monday-based weeks, `categories.ts` suggestion, `budget.ts` limit, week, ghost, account, settlement, projection, limit scheduling, `importing.ts` statement flags and effect. `fixtures/november.ts` is the sample month behind every screenshot. `__tests__/domain.test.ts` holds 17 tests whose expected values are printed on the screens.
- `tools/gen-tokens.py` — regenerates the two style files from `../design/tokens.json`. Run it after editing tokens.

Needs: TypeScript `strict`, Vitest (`npm i -D vitest`), Tailwind 3. No runtime dependencies.
