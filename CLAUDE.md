# Argali

Personal-finance app for Romania. Java 21 / Spring Boot microservices in `backend/`, React + TypeScript +
Vite in `frontend/`, orchestrated by `docker-compose.yml`. `DESIGN.md` is the product/architecture spec;
`REFACTOR.md` is the authoritative backend code standard.

The frontend is being rebuilt from a design handoff. Those rules apply to frontend work:

@handoff/CLAUDE.md
@handoff-public/CLAUDE.md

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

## Where the frontend stands

All the screens in `handoff/docs/SCREENS.md` are built, on sample data. `frontend/src/app/store.tsx` is a
mock: the November fixture in memory, with today fixed at Sat 14 Nov 2026. Only sign-in, sign-out, "Export
my data" and "Delete my data" reach the backend. BUILD-PLAN step 9 replaces the store; the shape of
`AppActions` is what the screens are written against.

- `npm run dev`, then open `/?demo` to use the app with no backend and no session (development builds only).
  `?demo&sharing=nobody|invited|joined|active|even` picks a sharing state; `/_kit` shows the UI kit.
- Layout: `src/ui` (components), `src/features/<screen>`, `src/app` (shell, providers, store, selectors).
- Screens read figures from `src/app/selectors.ts`, which gets them from `src/domain`.
- **A new `--text-*` or `--spacing-*` key in `argali-theme.css` or `argali-public.css` must also be listed
  in `src/lib/utils.ts`.** Otherwise `cn()` reads a type style as a colour and silently drops it. A test checks.
- The signed-out pages (landing, sign up, sign in, code check, first day) are built from `handoff-public/`, in
  `src/features/public`. Their copy is `src/i18n/public-pages.json` (RO default, EN); their tokens are
  `src/styles/argali-public.css`. Which screen a path shows is `resolveRoute` in `features/public/routing.ts`.
  Sign up and sign in use the real register/login and Google; the code check and password reset are mocked
  until BUILD-PLAN step 4, Apple is hidden, and first-day setup is applied to the mock store.
- No screen uses the old ledger theme any more. Its CSS in `index.css` (and the shadcn dependencies) is dead
  weight, and removing it is what lets the `--ar-*` prefix go.
- `index.css` forces every button to 44px below 768px. Check target sizes above that width, or the rule
  hides a component that is too small.

## Frontend conventions that predate the handoff and still apply

- **Nothing touches `localStorage` directly.** Everything goes through `STORAGE_REGISTRY` in
  `frontend/src/lib/storage.ts`, and every entry declares a `cap`, an `eviction` policy and why it is safe to
  lose. `npm run logic-check` asserts this.
- **Routing is hand-rolled** in `frontend/src/lib/route.ts` (`ROUTES`, `usePath`, `navigate`, `goBack`) and
  dispatched in `src/App.tsx` and `src/app/AppShell.tsx`. There is no router dependency; add routes there.
- `npm test` runs the Vitest tests (domain, app logic, class merging); `npm run test:coverage` adds coverage,
  and `npm run typecheck` checks the app and the strict domain module. CI runs each check as its own job
  and publishes images only after the `ci-ok` job passes (`docs/ci-cd.md`). `npm run logic-check` is a separate
  pre-Vitest harness for the DOM-free lib modules; fold it into Vitest when convenient.

## Git

Branch from `dev` and PR into `dev`. Never commit to `main` directly.
