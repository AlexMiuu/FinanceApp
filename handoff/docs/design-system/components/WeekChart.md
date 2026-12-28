The week card shows the weekly pot, "Left this week" (7 x the daily limit minus what was spent), and one column per day.

- Title and `week-number` on top, the stamp "5 of 6 days under" in `brass`, and the equation line in `caption` under it ("824 saved earlier + 148 today + 310 Sunday").
- Columns are buttons (`aria-pressed`), at least 44px wide. The picked day gets a `tint` background, a bold letter, and its detail line above the chart ("Sat 14 · today 162 lei spent", "148 left").
- Bars: `accent`; today `ink`; a day over the limit `accent-over` with its figure in `over-text`. A future day is a dotted line and no figure.
- The dashed line is the daily limit at 50% opacity with its label ("Limit 310") above it on the right.
- Bars are scaled to one maximum (640 lei in the sample) so a big day shrinks the rest; the limit line moves with it. Do not scale each bar separately.
- Shared view stacks two segments per bar: You in `accent`, Mihai in `ink-muted`, with a key under the title and the limit raised to 620.
- Provide an `aria-label` on each column that says the day, the amount, and whether it is over.
