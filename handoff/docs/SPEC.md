# Argali frontend spec

## 1. Product and principles

- **One question first:** "How many lei can I still spend today?" It is the big white number on a colour block at the top of Home. Everything else is quieter.
- **Daily limit.** The user sets a limit per day (sample: 310 lei). Spending against it drives the number. The limit can change only from the next Monday, once a week, so the user builds a habit.
- **Week pot.** "Left this week" = the limit of each day this week minus what was spent so far. Under-spending a day carries into the pot; overspending draws it down.
- **Ghost balance.** What the account would hold if every day this month had stayed under the limit: the real account plus the lei spent above the limit on over-limit days. Always captioned "Not your money". It is the one piece of jargon the product keeps.
- **Shared.** A user can share costs with one partner. Each shared expense counts half toward each person's limit; the whole amount leaves the account of whoever paid; the other owes half. Settling clears what is owed.
- **Import, don't type.** The user can add expenses from a bank statement (CSV or PDF). Argali suggests categories; the user reviews and ticks rows; nothing is saved until confirmed.
- **Audience:** young and middle-aged users in Romania, all ages must be able to use it. Plain wording, large type, generous targets.
- **Revolut-influenced behaviour, Argali personality:** one number, one action, Undo instead of confirm, a floating pill menu that collapses to icons on scroll.

## 2. Stack and structure

Expected stack (confirm in the repo, do not change it): React + TypeScript + Tailwind v3, talking to Java/Spring services. Suggested module layout, adapt to the repo's conventions:

```
src/
  domain/            ← copied from handoff/starter/src/domain (pure TS, no React, tested)
  styles/            ← tokens.css, tailwind.preset.ts, fonts
  ui/                ← design-system components (Button, Chip, Segment, Card, ColourBlock, Toast, Field, Sheet, Nav…)
  features/
    home/ add/ import/ shared/ activity/ insights/ goals/ profile/
  app/               ← router, providers (theme, text size, toasts/undo), API client
```

- **Routing.** `/` Home, `/activity`, `/insights`, `/goals`, `/shared`, `/profile`. Add expense is an overlay opened with `?add` (or `/add` as a modal route) and Import is a step inside it. Opening Add or any sheet pushes a history entry; the browser Back button closes it. Leaving a sheet by Back restores focus to the control that opened it.
- **State.** Server state (expenses, income, limit history, pending limit, goals, partner link) via the repo's data layer. UI state (theme, text size, reduced motion, which sheet is open, draft amount) in the app shell. Persist theme, text size and reduced-motion in `localStorage` (guard with try/catch) and sync to the profile when signed in.
- **Time.** "Today" is the user's local date (Europe/Bucharest by default). The week is Monday to Sunday. Compute on the client with `src/domain/calendar.ts`, never with `new Date()` arithmetic inside components.

## 3. Design tokens

`design/tokens.json` is the source of truth; `starter/src/styles/tokens.css` and `tailwind.preset.ts` are generated from it (regenerate with `python3 handoff/starter/tools/gen-tokens.py` if tokens change). Every token carries a `usage` note: read them.

| Group | Tokens |
| --- | --- |
| Colour (dark default, light option) | `page`, `card`, `ink`, `ink-muted`, `edge`, `line`, `accent`, `accent-over`, `over-text`, `brass`, `ghost`, `block-ok`, `block-over`, `on-block`, `block-scrim`, `tint`, `nav-glass` |
| Type | Families `display` (Big Shoulders Display 700–900) and `sans` (Geist 400–700). 17 styles, e.g. `hero-number`, `week-number`, `amount-input`, `body`, `caption`. Sizes are `calc(Npx * var(--ts))`, with `--ts` set to 1, 1.15 or 1.3 from Profile → Text size |
| Spacing | `ar-1`…`ar-9` = 4, 8, 12, 16, 20, 24, 32, 36, 48 px |
| Radius | `card` 24, `sheet` 28, `toast` 16, `control` 14, `bar` 12, `pill` 999 |
| Shadow | `nav` (floating pill menu) and `panel` (desktop Add panel). No other element casts a shadow |
| Sizes | `target` 44, `field` 52, `cta` 56, `row` 60 |
| Breakpoints | `tablet` 640, `desktop` 1024 |

Rules that are not obvious from the tokens:

- The hero number is 20% of the viewport height, clamped between 34px and 168px (use `clamp(34px, 20dvh, 168px)`), not the fixed 168px in the token. Figures use tabular numerals. The week number is 34–52px by height.
- Cards have no border and no shadow. Rows inside lists have no divider lines; spacing separates them. Anything tapped is a pill (`rounded-pill`) or a 14px control.
- Never put black text on blue. Never use orange for a button.
- Load fonts with `font-display: swap`; Big Shoulders Display 700/800/900 and Geist 400–700 (self-host with `@fontsource` if the repo prefers).
- Icons are inline SVG, 24px, 2px stroke, round caps and joins, `currentColor`. Navigation, import, close, back and the view-swap on the status pill only. No emoji, no icon fonts. The mark is in `design/assets/logo/` (white on colour blocks, ink on light page).

## 4. Domain rules (all implemented and tested in `src/domain`)

| Rule | Function |
| --- | --- |
| Money is integer bani. Format: space (non-breaking) as thousands separator, comma decimal, no decimals unless present; `lei` unit follows smaller and in `ink-muted` | `formatLei`, `formatLeiWhole`, `formatSignedWhole`, `lei` |
| Add keypad: up to 5 integer digits, 2 decimals, one comma, leading zeros dropped | `pressKey`, `parseAmount` |
| What counts toward my limit: full amount, or half if shared (payer takes an odd bani) | `ownShare`, `daySpent` |
| The limit that applied on a day (past days keep old limits) | `limitOn` |
| Left today = limit − spent today. Hero shows whole lei rounded down; when over, whole lei over rounded up | `leftToday`, `heroNumber` |
| Week: per-day cells, pot left, equation (saved earlier + left today + limit × later days), days under | `weekView` |
| Good week = 5 or more of 7 days at or under the limit, stamped Sunday night | `isGoodWeek` |
| Ghost: sum over days this month (through today) of spend above the limit; kept = limit minus spend on finished days that stayed under | `ghost`, `ghostBalance` |
| Account: the user types it once ("what your bank shows today"); then every expense you paid subtracts its full amount and every income adds | `accountBalance` |
| Settlement: `owes = (you paid − partner paid) / 2` over shared, unsettled expenses. Positive: partner owes you | `settlement` |
| On pace for = spent so far ÷ day of month × days in month. Always labelled "A guess, not spent yet." | `projectMonth`, `monthLimit` |
| Limit change: 50 to 2 000 lei, step 10, effective next Monday, one pending change at a time; choosing the current value clears it | `scheduleLimit`, `applyPending` |
| Money put aside for a target comes from what was kept under the limit and does not count as spending | `availableToPutAside` |
| Category suggestion from the entry name (regex list), `null` when unsure | `suggestCategory` |
| Import: credits are "money in", left out and disabled; likely duplicates start unticked; effect line shows left today and ghost after import | `flagRows`, `importEffect` |

Categories (exact labels): Food, Transport, Home and bills, Going out, Health, Other.

### Golden numbers (sample month, today Sat 14 Nov 2026, limit 310)

Left today 148 (162 spent) · week pot 1 282 = 824 saved earlier + 148 today + 310 Sunday · 5 of 6 days under · account 4 230 · ghost balance 5 043 (+813 slipped away over 5 days) · Mihai owes you 138 (you paid 454, Mihai 178, fair share 316) · month spent 3 989, on pace for 8 548, November limit 9 300 · statement import: 6 rows tick, 477,73 lei.

## 5. Global behaviour

**Navigation.** Floating pill at the bottom: Home, Activity, **+** (Add), Insights, Goals; the plus is a 56px blue circle. It collapses to icons only while scrolling down and expands when scrolling up or near the top. Profile and Shared are reached from the avatar menu (top left) and the status pill / shared card; they show a back arrow and no pill. Desktop (≥1024px) replaces the pill with a sidebar.

**Header.** Home: avatar (left, opens a small menu: Shared, Profile), mark + ARGALI wordmark (right). Other tabs: avatar left, centred title, shared icon button right.

**Toast with Undo.** One toast at a time above the pill, 8 seconds, `role="status"`. Message says what happened with the number ("Added 45 lei · Food", "Marked as settled", "Next week stays at 310 lei a day"). Undo reverses the change; the toast then says what was undone ("Removed Mega Image").

**Number animation ("flap").** When the big number changes it rolls to the new value over 520ms (ease-out). On the Home pill flip (see SCREENS → Home) each digit flaps out in 380ms and back in over 480ms with a 45ms stagger per digit. With `prefers-reduced-motion` or Profile → Reduce motion on, every change is instant.

**Text size.** Profile → Text size: Standard / Large / Largest = `--ts` 1 / 1.15 / 1.3. Layouts must not clip or overlap at 1.3.

**Focus.** Opening a sheet or overlay moves focus into it and inerts the page behind; closing returns focus to the opener. Escape closes the top overlay (and the avatar menu).

**Forms.** Every input has a visible label (field label above, 14px uppercase `overline`), digits-only inputs use `inputmode="numeric"`, errors sit next to the field and say how to fix it.

## 6. Responsive

- Under 640px: phone layout, full width.
- 640–1023px: the phone layout in one centred column (max 560px) on `page`; Add opens as a centred 560px sheet over a scrim.
- 1024px and up: sidebar (236px), content max 1120px; Home is a two-row grid (colour block 7 cols beside the week card 5 cols, then three equal cards); Add is a 480px side panel; Shared is two columns. Keyboard: N opens Add (when focus is not in a field), arrow keys move across the week chart, Escape closes. Full spec: `docs/design-system/Desktop.md`. This is a proposal; build it after the phone screens pass.

## 7. Copy (exact strings)

Sentence case everywhere. Capitals only for the wordmark and `overline` labels. No emoji, no exclamation marks. Address the user as "you", the partner by name ("Mihai owes you 138"). Say what happened with the amount in it. Over the limit is said in words ("52 over", "52 lei over today. It slips into your ghost balance."). Never shame; the only reward is the stamp "5 of 6 days under".

Home: `Left to spend today` · `Over your limit today` · `162 of 310 lei spent` · `52 lei over. Into your ghost balance.` · `Left this week` · `824 saved earlier + 148 today + 310 Sunday` · `5 of 6 days under` · `Limit 310` · `In your account` · `What your bank shows today. This one is real.` · `Ghost balance` · `Not your money` · `In account` · `Slipped away` · `What you could have had if every day since 1 Nov stayed under 310.` · `Saving for: Winter coat` · `750 lei to go. Money you keep goes here.` · `Start with your bank balance` · `Yes, that is right` · `Change it` · `Shared left today` · `Shared this week`.

Add: `Went out` / `Came in` · `What was it · optional` · placeholder `Mega Image, coffee, Bolt…` · `Food · change` · `Split with Mihai` · `Again` · `Day and repeat` · `Import expenses` + `CSV or PDF statement` · hint `148 lei left today` / `Leaves 103 lei today` / `52 lei over today. It slips into your ghost balance.` / past day `Today stays at 148 left.` · button `Enter an amount` (disabled) then `Add 45 lei` · toast `Added 45 lei · Food` (`, split with Mihai`).

Shared: `Mihai owes you` · `Nobody owes anything` · `All even` · `Who paid so far` · `fair share 316 each` · `You paid 138 more than your half, so Mihai owes you 138.` · `Add a shared expense` · `Mark as settled` · `Shared this month` `split in half` · `Argali only does the arithmetic. It never moves money between you.` · states: `Share costs with someone` / `Invite someone` · `Waiting for them to join` / `Send the link again` / `Cancel invite` · `Nothing shared yet`.

All other screens' strings are in the screenshots and in `docs/design-system/Patterns.md`. When a string you need is not specified, write it in the same voice and list it in your summary so it can be reviewed.

## 8. Quality bar

- Domain: 100% of the functions in section 4 covered by tests (already in the starter; extend when you extend the domain).
- Each screen: screenshot test at 390×844 dark and light against the seed data; axe clean; keyboard walk; reduced-motion check.
- Lighthouse mobile: performance ≥ 90 on Home; no layout shift when the number animates; hero number text must be real text (not an image).
- No hard-coded colour, font size or spacing values in feature code (lint with a grep in CI: `#[0-9a-fA-F]{3,8}` outside tokens.css).
