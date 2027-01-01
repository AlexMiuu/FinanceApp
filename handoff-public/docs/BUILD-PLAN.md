# Build plan: public pages

Four steps. Do one at a time, run its check, and stop for review before the next. Spec: `PUBLIC-PAGES.md`.

## Step 1. Public foundations

**Prompt:** "Do step 1 of handoff-public/docs/BUILD-PLAN.md."

- Copy `starter/src/domain/salary.ts`, `onboarding.ts` and their test next to your domain module, and `starter/src/i18n/*`. Add `export * from './salary';` and `export * from './onboarding';` to its `index.ts`. They use your existing `money.ts` and `calendar.ts`.
- Copy `public-tokens.css` (import it after `tokens.css`) and `tailwind.public.ts` (add it to `presets`). Do not regenerate or overwrite the token files you have.
- Self-host Zilla Slab 600 and 700 with the latin-ext subset.
- Add a small `t(key, vars)` over the JSON (or load it into the repo's i18n library), the language toggle, `<html lang>`, the plan store in `sessionStorage`, the landing bar, the auth header and the ridge.
- **Check:** `npm test` shows the new tests passing; switching RO/EN changes every visible string and survives a reload.

## Step 2. Landing page

**Prompt:** "Do step 2 of handoff-public/docs/BUILD-PLAN.md: the landing page, sections 4.1 to 4.6, phone first, then the 760px layout."

- **Check:** images `00` to `13` match, both sets; the acceptance rows for the calculator and split pass; no sideways scroll at 360px; reduced motion leaves everything visible.

## Step 3. Sign up, sign in, code, first day

**Prompt:** "Do step 3 of handoff-public/docs/BUILD-PLAN.md: sections 5 to 8, against a mock auth client."

- **Check:** images `20` to `32` match; the full funnel works by keyboard; errors sit under their fields; a reload in the middle keeps the plan.

## Step 4. Real authentication

**Prompt:** "Do step 4 of handoff-public/docs/BUILD-PLAN.md. Read handoff-public/docs/API-NEEDS.md, find the auth service in the backend, and list the gaps before writing code."

- Use the repo's existing auth approach. Wire sign up, code, sign in, reset, Google, Apple and the one-time setup save.
- **Check:** end-to-end test from landing to Home against a test backend; rate limits and error states shown; no salary or email in logs.
