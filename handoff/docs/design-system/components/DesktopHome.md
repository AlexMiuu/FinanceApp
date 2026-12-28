From 1024px Home becomes a two-row grid: the colour block and the week card side by side (7 : 5), then the account, ghost balance and goal cards in three equal columns. Content is at most 1120px wide, with 36px side and 24px between cards.

- The colour block is a `radius-card` card, not full-bleed, text left aligned, number in `hero-number-desktop` (144px). Same fill rules as phone: blue on track, orange over, white text.
- The week card keeps the Focus view: the picked day widens, the others share the rest. The chart is 200px high instead of 176.
- The sidebar replaces the floating pill; the profile and Shared live at the bottom and in the list. The header row (avatar and mark) of the phone block is gone because the sidebar carries them.
- Hover on a card or row that opens something uses `tint`. Everything keeps its 44px minimum.
