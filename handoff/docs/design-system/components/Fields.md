Fields are quiet: outlines and lines, no filled boxes.

- Amount: a single line in `amount-input` (72px) over a 2px `ink` underline; the underline turns `accent` while focused. It is the first thing focused on Add. The amount turns `over-text` when the entry would push today over the limit.
- Text field: 52px, 1.5px `edge`, 14px radius, 17px text. The label above is `overline` (uppercase) and says "optional" in sentence case when it is. Placeholders use `ink-muted`.
- Day grid: seven buttons (58px, min 44px wide), a weekday and a date in `day-number`. Future days are dashed and `aria-disabled`.
- Checkbox: 24px native checkbox in `accent`, in a 44px row.
- "Day and repeat" is a disclosure row (`aria-expanded`) that shows the current choice at its end ("Today"). Day and repeat stay folded until needed so the first screen is amount, name, category.
- The Import button is always on Add: users should not have to type a whole statement.
- Focus is a solid 3px `ink` outline with a 2px gap; the amount line shows focus by its underline.
