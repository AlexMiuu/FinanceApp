# Open questions

Things the design has not decided, or that the prototype fakes. For each: what to build in the meantime. Leave a `TODO(decision #n)` comment where you apply a default, and mention it in your summary so the owner can decide.

| # | Question | Build this meanwhile |
| --- | --- | --- |
| 1 | **What does the partner share?** The Shared view of Home ("Shared left today 248", two-colour week) needs the partner's daily personal totals, not only the shared expenses. The invite copy says "You share totals only, never what you bought." | Daily totals per person, never entries. Request them from the API as `partnerDailyTotals`; if absent, hide the pill flip and the shared week view. |
| 2 | **Partner-paid shared expenses and my limit.** The Patterns rule says a shared expense counts half toward each person's limit. In the prototype, expenses the partner paid appear only in the Shared list and do not touch my day. | Follow the written rule: they count half toward my day. `ownShare` already supports `paidBy: 'partner'`. Needs the backend to mirror them into my ledger or return them in the same list. |
| 3 | **"You owe Mihai" state.** Only "Mihai owes you X" is designed. `settlement().owes` can be negative. | Same layout with the sentence `You paid 40 less than your half, so you owe Mihai 40.` and the colour block in `card`, not blue. Needs design review. |
| 4 | **Odd bani on a split.** Not specified. | The payer takes the odd bani (`ownShare`). |
| 5 | **Duplicate rule on import.** The prototype hard-codes which sample row is a duplicate. | Same amount within one day of a typed expense (`flagRows`). Tune with real statements. |
| 6 | **Very large amounts.** An older keypad sheet asked "are you sure" above 5× the daily limit; the new Add does not. | No confirm. The hint already shows the effect before submit, and Undo exists. |
| 7 | **Romanian copy.** The language switch lists Română but says it is not in the preview. | Put all strings in a catalogue now (keys, English values) so Romanian can be added. Do not machine-translate. |
| 8 | **Old palette on four screens.** In light theme, Activity, Insights, Goals and Profile use warm paper `#F3F1EA` and blue `#3D63F0` in the prototype; Home, Shared and Add use the tokens. | Build all from tokens. Their light theme will therefore look like Home's, which is the intent. |
| 9 | **History.** October's total (9 180) and the Jun–Oct month bars, plus "3 of the last 5" good weeks and the past-weeks list, are mock numbers. | Add a history endpoint (monthly totals, weekly good/under counts). Until it exists, show only the current month and current week. |
| 10 | **Which three "Again" chips?** Hard-coded as Lunch 38, Coffee 14, Bolt 18. | The three most frequent (name, most common amount) entries in the last 30 days; empty when there are fewer than three, row hidden when none. |
| 11 | **Editing an expense.** The prototype opens an older keypad sheet. | Reuse the Add screen, prefilled, with the button `Save changes`. Toast `Saved Lunch, 38 lei` with Undo `Change undone`. |
| 12 | **Desktop.** Only a design-system proposal exists (`docs/design-system/Desktop.md`, `design/screens/desktop-proposal`). | Build after the phone screens pass. |
| 13 | **Statement parsing.** Bank CSV columns and PDF layouts are unknown; the prototype uses a fixed sample. | Server-side parse to the `StatementRow` shape. Start with the user's own bank's CSV export, add PDF text extraction later. The browser never needs bank credentials. |
| 14 | **`NEW ENTRY · NO. n`** label on Add. The prototype shows a fixed 053. | Total entries ever added + 1, or drop the number if that is awkward. |
| 15 | **Time of day.** Activity rows show a time (`Food, 13:30`) but the domain keys on date. | Store `occurredAt` (ISO date-time with offset); derive the local date with the user's time zone (default Europe/Bucharest). New entries get "now" for today and 12:00 for past days. |
| 16 | **Help sheet and export.** Profile lists Help and Export; contents are not designed. | Help: a simple list of the plain-language explainers (daily limit, week pot, ghost balance). Export: CSV of expenses and income. |
| 17 | **Sign-in, onboarding, landing page.** Not part of this design. The first-run "Start with your bank balance" card is the only onboarding. The public landing page keeps the salary calculator as its funnel and is separate. | Use the repo's existing auth screens, restyled with tokens only if asked. A new user also needs a way to set a first daily limit: put it in Goals' "Change it" card with an immediate effect for the very first value. |
| 18 | **Delete my data.** The prototype switches it off. | Inline are-you-sure in Profile; the one allowed confirm. Server deletes; then sign out. |
