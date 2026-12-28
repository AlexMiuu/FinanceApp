Every action is a pill (or a 44px disc for an icon). There is one primary action per screen.

- Primary (`ar-cta`): `block-ok` with `on-block` text in `button`, 56px high, full width. Its label says what happens and the amount: "Add 45 lei", "Add 100 lei, split". When there is nothing to submit it stays visible but becomes an outline ("Enter an amount") with `aria-disabled="true"`, never hidden.
- Secondary (`ar-btn2`): 1.5px `edge` outline, 52px, 17px 600. Use for the second action ("Mark as settled", "Import expenses").
- Icon button: 44px disc on `tint`, with an `aria-label`. Import and Close live in the Add header.
- Undo is a underlined 700 word at the end of a toast, 44px tall. Any change the user can regret ends in a toast with Undo instead of a confirm dialog.
- Do not make the primary action red or orange; orange means over the limit.
