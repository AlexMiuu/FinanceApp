# Argali public pages: rules

These add to `handoff/CLAUDE.md`, which you already follow. They cover only what a signed-out visitor sees, plus first-day setup.

## Read first

1. `handoff-public/docs/PUBLIC-PAGES.md`: the spec.
2. `handoff-public/docs/BUILD-PLAN.md`: four steps, one at a time.
3. `handoff-public/docs/OPEN-QUESTIONS.md`: what the design leaves open, with defaults.

## Rules

1. Do not rebuild or restyle the app screens that are already in place. Change only what routing, the signed-out state and first-day setup need.
2. Every string comes from the public-page catalogue, in Romanian and English. Romanian is the default and addresses the visitor as "tu".
3. Salary tax and the plan come from `salary.ts` and `onboarding.ts`. Components do no arithmetic. The calculator takes out taxes only.
4. Headlines on these pages are Zilla Slab (`font-slab`). The app screens do not use it.
5. Add tokens beside the existing ones; do not replace them. The landing and sign-up layout changes at 760px (`min-[760px]:`).
6. Salary figures never go into URLs, logs or analytics.
7. Do not ship a promise the app cannot keep: see OPEN-QUESTIONS P2 (challenges and shared goals) and P5 (terms and privacy).

## Verify

- Existing tests stay green, and the new salary, plan and copy tests pass.
- Compare with `handoff-public/design/screens/public/` at 390×844 and 1280×800.
