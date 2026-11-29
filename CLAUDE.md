# Argali

Personal-finance app for Romania. Java 21 / Spring Boot microservices in `backend/`, React + TypeScript +
Vite in `frontend/`, orchestrated by `docker-compose.yml`. `DESIGN.md` is the product/architecture spec;
`REFACTOR.md` is the authoritative backend code standard.

The frontend is being rebuilt from a design handoff. Those rules apply to frontend work:

@handoff/CLAUDE.md

## Where the handoff and this repo differ

The handoff was written against an expected stack. Three of its instructions do not hold here, and the
repo wins — do not "fix" the code back towards the handoff text.

1. **Tailwind is v4 (4.3.2), configured CSS-first.** There is no `tailwind.config.js` and no PostCSS config:
   `@tailwindcss/vite` plus `@import "tailwindcss"` in `frontend/src/index.css`. The pack's
   `handoff/starter/src/styles/tailwind.preset.ts` is a **v3** preset and is inert here. Its replacement is
   `frontend/src/styles/argali-theme.css`, a v4 `@theme inline` block generating the same utility names.

2. **The raw token variables are prefixed `--ar-*`** in `frontend/src/styles/argali-tokens.css`, unlike the
   pack's unprefixed `tokens.css`. Four names (`--card`, `--accent`, `--font-sans`, `--brass`) collide with the
   outgoing ledger theme in `index.css`, and an unprefixed import would repaint the running app. **Utility
   names are unchanged** — `bg-page`, `bg-block-ok`, `rounded-card`, `text-hero-number`, `p-ar-4` all work
   exactly as the handoff documents. The prefix can be dropped once the ledger theme is gone.

3. **`strict` is scoped to the domain module**, via `frontend/tsconfig.domain.json`. The rest of the frontend
   is not strict yet. `frontend/tsconfig.app.json` also sets `verbatimModuleSyntax`, `noUnusedLocals`,
   `noUnusedParameters` and `erasableSyntaxOnly` — type-only imports must use `import type`.

## Frontend conventions that predate the handoff and still apply

- **Nothing touches `localStorage` directly.** Everything goes through `STORAGE_REGISTRY` in
  `frontend/src/lib/storage.ts`, and every entry declares a `cap`, an `eviction` policy and why it is safe to
  lose. `npm run logic-check` asserts this.
- **Routing is hand-rolled** in `frontend/src/lib/route.ts` (`ROUTES`, `usePath`, `navigate`) and dispatched in
  `src/App.tsx`. There is no router dependency; add routes there.
- `npm test` runs the domain tests (Vitest). `npm run logic-check` is a separate pre-Vitest harness for the
  DOM-free lib modules; fold it into Vitest when convenient.

## Git

Branch from `dev` and PR into `dev`. Never commit to `main` directly.
