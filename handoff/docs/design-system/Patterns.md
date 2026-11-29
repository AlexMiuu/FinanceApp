# Patterns

Rules for the flows that cross components. Each is in the redesign today.

## Add expense in two taps

Open with the plus. Type the amount (focused on open) and tap the primary button; the name and category are optional. Argali suggests a category from the name (Food for "Mega Image", "pizza", "coffee"; Transport for "Bolt", "metrou"; Home and bills for "chirie", "Enel"; Going out; Health) and says it is suggested. The chip row offers repeats ("Lunch 38"). Day and repeat stay folded. The hint above the button always says what is left today after this entry. A past day only changes the week, so the hint says "Today stays at 148 left."

## Import a statement

Import expenses is on Add (button) and in the Add header (icon). Choose a CSV or PDF, review the list with categories Argali suggested, untick what does not belong, then add. Entries the user already typed are spotted and left out. Nothing is saved until the list is confirmed; the result ends in a toast with Undo.

## The ghost balance

Money spent on days over the limit slips into the ghost balance, shown as the dashed stretch of a bar beside the real account. Always caption it "Not your money". Never put it in a position where the user could read it as spendable.

## Sharing states

Nobody (Shared card invites), Invited (waiting, resend or cancel), Just joined (nothing shared yet, Shared page offers the first shared expense), Active (the owes number, who paid, the list), All even (stamp, nothing owed). A shared expense counts half toward each person's limit and week, the whole amount leaves the account of whoever paid, and the other owes half. Settling clears what is owed and can be undone.

## Changing the daily limit

One change per week, effective next Monday. The control shows "From Mon 16 Nov" and a plain sentence about habit. Saving says when it starts. Past days keep their old limit.

## Undo instead of confirm

Anything that changes money, sharing or the limit is applied immediately and ends in a toast with Undo (8 seconds). Dialogs that ask "are you sure" are not used.

## Over the limit

The colour block turns `block-over`; the number shows how far over the limit the user is ("34") under "Over your limit today"; the pill says "344 of 310 lei spent". The week chart's bar for that day turns `accent-over` and its figure `over-text`. When adding an entry would push today over, the amount turns `over-text` and the hint says so before the user commits.
