# Screens

Reference images: `design/screens/phone/<name>_dark.png` and `_light.png` (390×844 at 1.5×). Sample data: `src/domain/fixtures/november.ts`, today Sat 14 Nov 2026, limit 310 lei, partner "Mihai", user "Ana Ionescu".

Component guidelines for the pieces named here are in `docs/design-system/components/*.md`; their live previews are `design/reference/previews/*.html`.

**Light theme note.** Home, Shared and Add were built to the tokens (cool page `#f4f6f7`, blue `#2340d9`). Activity, Insights, Goals and Profile in the prototype's light theme still use an older warm paper and a different blue. Build all screens from the tokens; treat those four light images as layout references only.

---

## 1. Home `01-home`, `01b-home-cards`, `17-home-over-limit`

**Purpose.** Answer "how much can I spend today?" and show the habit.

**Layout, top to bottom (scrolls as one page; the pill menu floats over it):**

1. **Colour block** (`block-ok`, or `block-over` when over). Header row: avatar disc (left, 44px, `block-scrim`, has a small white status dot), mark + ARGALI (right). Then the label `Left to spend today`, the hero number (white, 20dvh), the unit `lei`, and the **status pill** (`block-scrim`, 44px tall): `162 of 310 lei spent` with a swap icon.
   - Over the limit: block turns orange, label `Over your limit today`, the number is how far over (`52`), the pill says `52 lei over. Into your ghost balance.`
2. **Week card** (`card`): title `Left this week`, brass stamp `5 of 6 days under` (top right), the pot `1 282 lei`, the equation line `824 saved earlier + 148 today + 310 Sunday`. Then the **Focus view** of the week chart: a detail line for the picked day (`Sat 14 · today  162 lei spent  148 left`), and seven columns M–S. The picked day is wider and shows its amount large; other days are narrow with the amount above; a dashed line marks the limit with the label `Limit 310`; over-limit days are `accent-over` with the amount in `over-text`; the future day is a dotted stub. Each column is a button (44px wide minimum when picked; narrow ones still get a 44px hit area) with an accessible name such as `Wednesday 11 November, 376 lei spent, 66 over the limit`. Arrow keys move between days. Tapping a past day changes the detail line only; it never navigates.
3. **In your account** card: `4 230 lei`, `What your bank shows today. This one is real.` Tapping Change opens an inline field (`What your bank shows, in lei`, digits only, Save/Cancel); saving shows toast `Balance set to 4 230 lei`.
4. **Ghost balance** card (dashed `ghost` outline): title, pill `Not your money`, description, number `5 043 lei`, `+813 lei` on the right, a bar: solid stretch = account, hatched dashed stretch = slipped away, with legend `In account 4 230` / `Slipped away 813`. Never styled so it could read as spendable. Accessible name: `In your account 4 230 lei, real. Ghost balance 5 043 lei: the account plus 813 lei that slipped away on days over the limit. Not your money.` With nothing slipped, the description says `No day has gone over this month, so the ghost is the same as your account.`
5. **Shared card** (variants in section 3): `Shared · Mihai owes you · 138 lei ›` opens the Shared page.
6. **First-run balance question** (only until answered): `Start with your bank balance` with `Yes, that is right` (primary) / `Change it`. Answering never shows it again.
7. **Goal card**: `Saving for: Winter coat   450 of 1 200 lei`, progress bar, `750 lei to go. Money you keep goes here.`

No log of today's expenses on Home (that is Activity). No quick-add chips.

**Pill flip (sharing active only).** Tapping the status pill switches between "you" and "shared" (no separate toggle). The pill rotates on its horizontal axis (500ms) while the hero number flaps: out 380ms, content swaps, in over 480ms, digits staggered 45ms. Shared view: label `Shared left today`, number `248` (2× limit − both people's spend = 620 − 372), pill `372 of 620 lei spent` (you 162 + Mihai 210); week card titled `Shared this week` with two-colour columns (You / Mihai), limit `620`; stamp counts days where the combined total stayed ≤ 620; the account and ghost cards are replaced by the Shared card. Image: `02-home-shared-view`. The flip is available only when sharing is Active; otherwise the pill is not a control.

**Data.** `leftToday`, `heroNumber`, `weekView`, `ghost`, `accountBalance`, `settlement`. Partner totals for the shared view: see OPEN-QUESTIONS #1.

**Acceptance.** Golden numbers match; block colour follows status; flap and flip run once per change and are instant under reduced motion; the week chart is fully visible above the fold at 390×844 without scrolling; the page has one `h1`-equivalent (the number's label) and landmarks for the week and each card; axe clean.

---

## 2. Add expense `04-add-empty`, `05-add-filled`, `16-add-pushes-over`

**Purpose.** Two taps: type the amount, press the button.

Full-screen overlay (centred sheet on tablet, side panel on desktop). Focus goes to the amount field on open.

Top to bottom:
1. Header row: label `NEW ENTRY · NO. n` (overline), a segmented control `Went out` / `Came in`, an import icon button (opens Import), a close button.
2. **Amount**: huge display input (72px, 900), unit `lei` right-aligned, underline in `accent` while focused. Digits only; `,` or `.` gives a decimal comma; up to 5 integer digits and 2 decimals. The soft keyboard is the device's numeric keypad (`inputmode="decimal"`), not a custom pad.
3. `WHAT WAS IT · optional` text field, placeholder `Mega Image, coffee, Bolt…`.
4. **Chips**: the category chip shows the suggestion as `Food  change` (appears as the name is typed, using `suggestCategory`; the user can tap to pick any of the six categories) and, when sharing is Active, `Split with Mihai` (toggle).
5. `AGAIN`: three repeat chips (`Lunch 38`, `Coffee 14`, `Bolt 18`). Tapping one fills name, amount and category; the user still presses the main button. The prototype hard-codes these three; the rule for choosing them is open (OPEN-QUESTIONS #10).
6. `Day and repeat · Today` (folded). Opens: day chips `Today`, `Yesterday`, the day before (`Thu 12 Nov`), `Other day`, and a repeat toggle. A past day changes the week and month but not today.
7. `Import expenses  CSV or PDF statement` outline button (always present).
8. **Hint** above the button, always says what is left after this entry: `148 lei left today` (nothing typed), `Leaves 103 lei today`, or in `over-text`: `52 lei over today. It slips into your ghost balance.` When the amount would push today over, the amount itself also turns `over-text` before the user commits. For a past day: `Today stays at 148 left.`
9. **Primary button** (56px, blue, full width): disabled `Enter an amount`, then `Add 45 lei`. For income: `Add income`.

**On submit.** Applies immediately: the overlay closes, Home's number rolls to the new value, toast `Added 45 lei · Food` (+ `, split with Mihai`) with Undo. Income: toast `Income added: 500 lei`. Category falls back to the suggestion, then to Food. Name falls back to the category name. Amount must be > 0.

**Acceptance.** Add an expense in two taps (type amount, press button); Enter submits when an amount is set; Escape and browser Back close without saving; focus returns to the opener; undo removes the entry and the number rolls back.

---

## 3. Shared `03-shared`, `18`…`21`

Opened from the avatar menu, the Shared card, or the Home pill. Back arrow, mark, no pill menu.

States (also the Home card variants):
| State | Home card | Shared page |
| --- | --- | --- |
| Nobody | `Share with someone — Split rent, groceries and bills` (avatar + dashed `+`) | `Share costs with someone` / explanation / `Invite someone` / `They get a link. You share totals only, never what you bought.` (`18`) |
| Invited | `Invite sent — Waiting for them to join` (avatar + `?`) | `Waiting for them to join` / `Send the link again` / `Cancel invite` (`19`) |
| Just joined | `Shared — With Mihai · nothing yet` | `Nothing shared yet` / `Add a shared expense` / `Argali only does the arithmetic. It never moves money between you.` (`20`) |
| Active | `Shared — Mihai owes you  138 lei ›` | main page below (`03`) |
| All even | `Shared — Nobody owes anything  All even ›` | stamp `All even`, `0 lei`, list shows settled rows (`21`) |

**Active page.** Colour block (`block-ok`) `Mihai owes you` / `138 lei` / `You and Mihai`. Card `Who paid so far` with `fair share 316 each`, a two-segment bar (`You paid 454` | `Mihai paid 178`) and the sentence `You paid 138 more than your half, so Mihai owes you 138.` Primary `Add a shared expense` (opens Add with split on). Outline `Mark as settled` (all open shared expenses become settled; toast `Marked as settled`, Undo). List `Shared this month · split in half`: rows with a letter avatar (A / M), name, `You paid, Thu 5 Nov` (+ `, settled`), amount at the right; no divider lines.

**Rules.** A shared expense counts half toward each person's limit and week; the whole amount leaves the payer's account; the other owes half. Settling clears what is owed. Invitations: the link carries no spending data; only totals are shared (OPEN-QUESTIONS #1).

**Acceptance.** Golden: owes 138, fair share 316; every state reachable and labelled; "Mark as settled" undoable.

---

## 4. Import a statement `06-import-pick`, `07-import-review`

Opens from Add (button or header icon). A sheet.

**Pick.** Title `IMPORT EXPENSES`. Dashed drop zone: `Choose a CSV or PDF statement`, `Download it from your bank's app or internet banking, then pick it here.`, primary `Choose file`, link `Try with a sample statement` (dev/demo only; remove or gate in production). Reassurance list: `Argali never logs in to your bank. You pick the file.` / `Nothing is saved until you have checked the list.` / `Expenses you already typed are spotted and left out.` Wrong file type: `"notes.txt" is not a CSV or PDF. Export the statement as CSV or PDF from your bank and choose that file.`

**Review.** Back arrow and close. Title `CHECK BEFORE IMPORTING`, `statement-november.csv: 8 rows, 8 to 14 Nov`, links `Tick all` / `Untick all` and `Choose another file`. Each row: checkbox (44px target), merchant name, `Sat 14 Nov, POS FARMACIA TEI…` (raw bank text, small), amount (`−34,50`), and a category dropdown button that opens a picker of the six categories. Row flags: `Money in, not an expense. Left out.` (disabled, unticked) and `Looks like "Dentist, 280" you typed on Wed 11. Left out.` (unticked, can be ticked; if ticked: `...Ticked, so it will be counted twice.`). Sticky footer: effect line `After this import: 87 lei over today, ghost balance 1 029 (164 more).` and primary `Import 6 expenses, 477,73 lei` (disabled `Tick at least one row`).

**On import.** Entries are saved with source "statement". Toast `Imported 6 expenses. See them in Activity.` with Undo. Activity shows a banner (section 5).

**Acceptance.** Golden for the sample: 6 ticked, total 477,73; effect numbers equal `importEffect`. Parsing (CSV columns, PDF text extraction) is server work: OPEN-QUESTIONS #13.

---

## 5. Activity `08-activity`

Header: avatar, title `Activity`, shared icon button. Then `Spent in November`, `3 989 lei`, `38 expenses`, `+7 400 lei income in November`. Outline `Import expenses`. Search field (`Search name or amount`) beside a `Filter` button (badge with the number of active filters; accessible name `Filter, 2 on`).

**List.** Grouped by day, newest first. Group header: `Today, Sat 14 Nov` and the day total at the right (`162 lei`); over-limit days add `, over the limit` in `over-text` weight 600; a filtered day shows `38 of 162 lei`. Rows: name, `Food, 13:30` (+ `, your half of 90` for shared, `, from statement`), amount `−38` and a chevron. No divider lines. Tapping a row expands it: `Edit`, `Again` (adds the same entry today), `Delete` (immediately, toast with Undo `Restored Lunch`).

**Filter sheet.** Multi-select categories; source `Everything / Typed by you / From a statement`; days `All days / Only days over the limit`; sort `Newest first / Largest first` (largest-first shows the weekday in each row); `Clear all`; apply button `Show 12 expenses` or disabled `Nothing matches`. One Filter button holds all filters.

**Import banner** after an import: `6 expenses from statement-november.csv added, 477,73 lei in all.` with `Show them` (filters to From a statement), `Undo`, dismiss.

**Empty search:** `No expenses match. Clear the search or pick another filter.`

---

## 6. Insights `09-insights`

Header as Activity. `Spent in November so far` `3 989 lei`; delta line `351 lei saved so far, against your limit` (`accent`) or `N lei over your limit so far` (`over-text`). For the month, a dashed forecast box: `On pace for 8 548 lei by 30 Nov, 752 under your November limit of 9 300. A guess, not spent yet.` Segment `This week` / `This month`.

**Cumulative line chart:** your spending (solid, accent) against the dotted line of "spending exactly your limit each day"; end dot. Scrubbing (drag, or ←/→ keys, Escape to release) updates the number and delta to `Spent by the end of Wed 11 Nov`. Caption: `The dotted line is spending exactly your limit. Drag across the chart to read a day.` The chart is an SVG with an accessible text summary.

**Month by month:** six bars (Jun–Nov), a limit tick per month, current month has a dashed outline up to the projection; tapping a month changes the note below (`October: 9 180 lei, 430 lei under that month’s limit.`). Past months need real history (OPEN-QUESTIONS #9).

**Categories:** `Needs attention` group first (categories over their monthly limit), then `On track`. Row: icon, name, `212 / 500`, bar against the limit (orange when over), note `N over` / `N left` / `No limit set`, `% of spending`. Tapping a row opens Activity filtered to that category. `Edit limits` toggles an edit mode with − / + steppers in 50 lei steps (0 = no limit, max 9 950); hint `Monthly limit for each category, in steps of 50 lei. Zero means no limit.`

---

## 7. Goals `10-goals`

Header as Activity. `Daily limit this week` `310 lei`, `2 170 lei a week`.

**Change it** card: `From Mon 16 Nov`, status `Stays the same` / `20 lei less each day, not saved yet` / `…, scheduled`; a stepper (− / typed field / +, step 10, 50 to 2 000) with `lei a day`; help text `So far this month you have averaged 285 lei a day, and 9 of 14 days were under your limit. Your limit changes once a week, on Monday, so each amount gets seven days to become a habit.` Primary button: `Schedule 280` (or `Keep 310 next week`, or disabled `Enter 50 to 2 000`). After saving: toast `280 lei a day starts Mon 16 Nov` with Undo; the card shows `Starts in 2 days. Until then your limit stays at 310.` and a `Cancel change` action (toast `Change cancelled. Next week stays at 310`). Past days keep their old limit.

**Good weeks** card: `3 of the last 5`; `A good week is 5 or more days under your limit.`; this week's dots (✓ under, ! over, dotted for future) with accessible names; a list of weeks with `Good week` or `N short` marks; a progress line `On track for a good week. It is stamped on Sunday night, once the week is complete.` / `Five days under the limit makes a good week. 2 to go.`

**Targets** (`Saving for`): list with progress, `750 lei to go`. `Put money aside` opens an inline amount (default the smaller of 50, what the target needs, and what is available); validation `That is more than the 1 016 lei you have kept and not yet put aside.` / `This target only needs 750 lei more.`; toast `Put 50 lei aside for Winter coat` with Undo. `New target`: name (30 max) and total (≥ 50). Note: `You have kept 1 016 lei under your limit this month. Money you put aside comes from what you kept. It does not count as spending.` (1 016 = `ghost().kept` in the sample; with money already put aside the text adds `and put 50 of it aside`.)

---

## 8. Profile `11-profile`

Reached from the avatar menu; back arrow. Card with the user's initial, name and email. Then: `THEME` Dark / Light · `TEXT SIZE` Standard / Large / Largest · `LANGUAGE` English / Română (Romanian copy is not written yet: OPEN-QUESTIONS #7) · switches `Reduce motion` and `Evening reminder` (a nudge at 20:00 on days with nothing logged) · `Daily limit` (`310 lei a day`, plus the pending change) · `Shared` status · `Help` · `Export my data` (CSV) · `Delete my data` (the one place with an inline are-you-sure) · `Sign out`. The prototype also has `Reset sample data`; it is a demo control, not part of the product.

---

## 9. Navigation and overlays

Floating pill `Navigation` (`01b-home-cards` bottom): five items, the plus is a 56px blue circle; current item has a `tint` fill and a bold label; collapses to icons while scrolling down. Avatar menu (Home): popover with `Shared` and `Profile`, closes on outside press or Escape and returns focus to the avatar. All sheets (Import, Filter, Help) trap focus, close with Escape and Back.
