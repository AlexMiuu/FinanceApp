# Landing, sign up, sign in and first day

Everything a visitor sees before the app. The landing page is a funnel built on a salary calculator: see your take-home, split it, then sign up to keep the plan.

- Images: `design/screens/public/` (index in its `INDEX.md`).
- Copy: `starter/src/i18n/public-pages.json`, every string in English and Romanian. Fill placeholders with `starter/src/i18n/plural.ts`.
- Numbers: `starter/src/domain/salary.ts` and `onboarding.ts`. Components do no arithmetic.
- Read-only reference from the prototype: `design/reference/public/` (`markup.html`, `logic.js`, `styles.css`, `motion.js`). Do not copy them into the app.

## 1. Routes and flow

| Route | Screen | Back arrow goes to |
| --- | --- | --- |
| `/` (signed out) | Landing | none |
| `/signup` | Sign up | landing |
| `/signin` | Sign in | landing |
| `/verify` | Code check | sign up |
| `/setup` | First day | see OPEN-QUESTIONS P3 |

- Signed in: `/`, `/signup` and `/signin` show Home. Signed in but setup not finished: `/setup`.
- Email sign up: landing → sign up → code → setup → Home.
- Google or Apple on **sign up** → setup. On **sign in** → Home.
- The browser Back button follows the same steps. Each route sets `document.title`, scrolls to the top and moves focus to its headline.

### The plan travels with the visitor

Salary mode and value, the split, the chosen goal and challenge live across landing → sign up → code → setup. Keep them in `sessionStorage` (they must survive a reload and the Google/Apple redirect). Never put them in a URL, a log or analytics. Send them to the server once, when setup finishes, then clear them. Clear them too after signing in to an existing account.

## 2. Shared pieces

**Language.** Romanian for everyone at first. `RO | EN` is on the landing bar and every auth header; the choice is remembered and sets `<html lang>`. Each button has the full name as its accessible label and its own `lang`.

**Theme.** Dark by default. The Dark/Light switch is in the landing footer only.

**Type.** Headlines use Zilla Slab (`font-slab`, weights 600 and 700); numbers Big Shoulders Display; everything else Geist. Text styles and the two new colours are in `design/tokens.additions.json`. Slab is for these pages only.

**Landing top bar** (sticky).
- Under 760px: row one has the language toggle (left) and mark + ARGALI (right), 60px. Row two has two equal pills, 48px: `Sign in` (outline) and `Create account` (blue). The bar sticks at `top: -60px`, so row one scrolls away and the two buttons stay.
- From 760px: one row, 76px, sticks at the top: brand left; language, Sign in, Create account right. Content lines up with a 1080px width.

**Auth header** (sign up, sign in, code, first day): 44px round back button, language toggle, brand on the right. Not sticky.

**Ridge background** (`design/assets/public/ridge.svg`), on the four auth screens only: fixed to the bottom, full width, height `clamp(170px, 34vh, 340px)`, behind the content, `pointer-events: none`, `aria-hidden`. Fields and outline buttons get a `page` fill so the ridge never runs under their text. Link text over it measured about 7.9:1 (dark) and 4.9:1 (light).

## 3. Layout

| Width | Landing | Auth screens |
| --- | --- | --- |
| under 560px | full width, 20px side padding | full width, 20px |
| 560–759px | one column, max 560px, centred | max 480px, centred |
| 760px and up | **one centred column**, max 720px per section | max 480px, centred |

The landing and auth pages use 760px, not the app's 640/1024 breakpoints. Add it as `min-[760px]:`.

From 760px on the landing page: section top padding 104px (first section 56px), headings and intro text centred, intro 19px and at most 52 characters wide, cards padded 28×32, the square grid has 16 columns (10 on phones). Under 760px: section top padding 44px, gap 16px, cards padded 18×16, radius 24.

## 4. Landing, top to bottom

### 4.1 Headline and salary calculator (`01`, `12`, `13`)

`hero.title`, `hero.sub`, then one card:
1. Segmented control: From my gross (default) / From take-home. Switching converts the current figure (8 000 gross becomes 4 680 take-home and back).
2. One field: digits only, at most 6, default 8000, `inputmode="numeric"`, 64px figure, `lei` on the right.
3. Result: `You take home 4 680 lei` (or `Your gross is …`).
4. A bar: blue = what you keep, striped = tax. Its accessible name is `calc.barLabel`.
5. Three lines: CAS, CASS, income tax, each with a minus.
6. Below the full-time minimum (gross under 4 325 or take-home under 2 699): `calc.belowMinimum`.

Only taxes are taken out. Do not add rent, food or any other assumed cost.

### 4.2 Give every leu a job (`02`, `03`)

- A colour block: the amount left and one of four lines. Nothing assigned → `split.none`; partly → `split.some`; exactly zero left → `split.all`; over → orange block, amount over, `split.over`.
- A grid of squares (`planSquares`): 1 square = 100 lei up to 6 000, then 250, 500. Colours, in this order: Rent and bills `job-home`, Food `block-ok`, Transport `ink`, Fun striped `accent`, Savings `brass`; unassigned = dashed `edge` outline; over = extra `block-over` squares (at most 20). The grid is one image with the label `split.gridLabel`.
- The note "One square is 100 lei." (plus "The last one is smaller." when net is not a multiple).
- Five rows: colour key, name, −, typed amount, +. `stepJob` moves by one square; when less than a square is left, + takes exactly the rest. All rows start at 0.
- `split.inApp`.

### 4.3 Name what you are saving for (`04`, `05`)

Chips: Holiday 3 000 (default), Emergency cushion 10 000, Winter coat 1 200, Your own (name up to 30 characters and a price, default 5 000). Show name and price, a row of brass bars climbing (one per month, at most 24; 12 dashed outlines when there is no date), then:
- `At 600 lei a month you get there in 5 months, May 2027.` (`monthsToGoal`, `goalMonth` from today's date; the monthly amount is the Savings row),
- or `Put something in Savings and it gets a date.`, or `Give it a price.`

### 4.4 Prove it for one week (`06`–`08`)

A demo; nothing is saved. Chips: No food delivery (default), No taxis, Cook at home, Weekly cap. Choosing one resets the demo.
- Day rules: seven tiles (L M M J V S D / M T W T F S S). Monday to Saturday kept (blue, tick); Sunday dashed, "not yet". The log button breaks Saturday (orange, cross, the row shakes) and shows the "Broken today" line. `Undo` restores it.
- Weekly cap: `90 of 150 lei`, a bar; each tap adds 40 (at most three taps). Over 150 the figure and bar turn orange with `challenge.capOver`.

Each tile's accessible name is the full day and state.

### 4.5 Two salaries, one plan (`09`)

Static example: three shared rows (A = you, M = Mihai), `Mihai owes you 45 lei` with Settle up / Undo, then a shared goal bar (you blue, Mihai `ink`, rest striped) and `shared.note`.

### 4.6 The rest, the end card, the footer (`10`, `11`)

Four tiles in two columns; two cards ("A tracker, never a wallet", "Who the maths is for"); a blue card titled `Your plan has 4 100 lei spoken for.` (or `4 680 lei is waiting for a plan.` when nothing is assigned) with a white `Keep this plan` button (`on-block-ink` text) → sign up. Footer: theme switch and `footer.rates`.

## 5. Sign up (`20`–`22`, `26`)

1. `signup.title`.
2. Plan card: Take-home figure, an allocation bar in the job colours (striped remainder), and one line: savings and what is left or over; or `signup.nothingSplit`.
3. Email (`type="email"`, `autocomplete="email"`).
4. Password, hint `(10 characters or more)`, `autocomplete="new-password"`, a Show/Hide button. Allow paste. No composition rules.
5. `Create account`, then `or`, Continue with Google, Continue with Apple, `I already have an account`.

Errors, in this order: `error.email`, `error.passwordShort` (`signupError`).

## 6. Sign in (`30`–`32`)

`signin.title`, `signin.sub`, a decorative week of bars (heights 54, 70, 46, 100 orange, 62, 58 per cent, then a dashed outline; `aria-hidden`), email, password (`autocomplete="current-password"`), `Sign in`, then one row with `Forgot password` and `Create an account`. Google and Apple sit at the bottom of the screen.

- Empty or malformed: `error.signinEmpty`.
- Forgot password with no valid email: `signin.resetNeedsEmail`. With one: `signin.resetSent`, whether or not the account exists.

## 7. Code check (`23`, `24`)

`code.title`, `code.sentTo`, one field: 6 digits, `inputmode="numeric"`, `autocomplete="one-time-code"`, large spaced figures. Enter or `Confirm` submits; `Send it again` answers `code.resent`. Fewer than 6 digits: `error.code`. The prototype accepts any 6 digits; the server must check them.

## 8. First day (`25`, `27`)

`setup.title`, then:
1. **Daily limit** card: −10 / figure / +10, typed value allowed. Prefilled by `suggestedDailyLimit`: (take-home − rent and bills − savings) / 30, rounded down to 10. The line under it says which sum was used (`setup.whyPlan`, `setup.whyNoSplit`, `setup.whyNoSalary`), then `setup.weekly`.
2. **Bank balance** card: prefilled with take-home, 0 allowed. This is the account anchor, so Home never shows the first-run balance card for this user.
3. **Challenge** card: the rule chosen on the landing page, `Start it today` (default) / `Not now`. See OPEN-QUESTIONS P2.
4. `Open Argali`.

Errors: `error.limit` (under 10), then `error.bank` (empty).

**What finishing setup saves:** the daily limit (effective today, the only time a limit is immediate); the account anchor; monthly category limits from the split (Food → food, Transport → transport, Rent and bills → home, Fun → fun; 0 = none); the goal (see OPEN-QUESTIONS P4); the challenge (see OPEN-QUESTIONS P2). The salary and the Savings figure are not stored.

## 9. Motion

All of it is off with `prefers-reduced-motion`: values change at once and nothing is hidden waiting to appear.

| What | How |
| --- | --- |
| Auth screen enters | slides up 12px, 420ms, `cubic-bezier(.2,.7,.2,1)` |
| Landing headline, then the rest | fade and rise 18px, 550ms, 80ms apart |
| Goals, challenge, shared, "rest" sections | fade and rise 26px once, when they enter the view |
| Calculator result, amount left, goal price, take-home | count from the old value, 650ms ease-out |
| A square that gets a job | scale .5 → 1.12 → 1, 340ms |
| Goal bars | grow from the bottom, 500ms |
| Allocation and cap bars | width, about 600ms with a little overshoot |
| Going over; a broken day | side-to-side shake, 550ms |
| Pressing a button or chip | scale .93, 140ms |

Numbers must stay real text while they count, and the final value must be what a screen reader hears.

## 10. Build it better than the prototype

The prototype takes shortcuts. In the app:
- Each form is a real `<form>`; Enter submits.
- Put each error under its field, linked with `aria-describedby` and `aria-invalid`, and focus that field. The prototype shows one message above the button.
- Add `scroll-padding-top` (72px phones, 88px wide) so the sticky bar never covers the focused control.
- Debounce the calculator's `aria-live` announcement so it is not read on every keystroke.
- Disable the submit button and keep its label while a request runs.
- Remove the line "This is a prototype, so no email is sent".

## 11. Acceptance checks

| Do | Expect |
| --- | --- |
| Open `/` in a new browser | Romanian, dark, 8000 gross → 4 680 |
| Switch to From take-home | field 4680, gross 8 000 |
| Type 2000 gross | 1 256, and the below-minimum note |
| Assign 1 800 / 900 / 300 / 500 / 600 | 580 de lei without a job; 47 squares; Holiday: 5 months |
| Set rent to 4 000 | orange block, 1 620 over |
| Keep this plan → sign up | take-home 4 680, "Economii 600 de lei. 580 de lei fără o treabă." |
| Password `scurt` | `error.passwordShort` |
| Finish to setup | limit 70, bank 4680 |
| Sign up without splitting | limit 150 |
| 390, 800 and 1280px wide | no sideways scroll; layout as in the images |
| Keyboard only, both themes | every control reachable with a visible focus ring; axe clean |
