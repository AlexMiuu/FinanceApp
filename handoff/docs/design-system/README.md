ARGALI is a personal finance tracker for people in Romania. Its one job is to say, at a glance, how many lei the user can still spend today, and to make the next step (add an expense, import a statement, share a cost) take two taps. It is built mobile first; desktop is a variant of the same system.

## Content fundamentals

- Plain words. Say "Left to spend today", "Left this week", "In your account", "Shared", "Mark as settled". Do not say "budget remaining", "allowance", "household" or "reconcile".
- Keep one term of art: **ghost balance**, what the account would hold if the user had kept their habits, shown with the line "Not your money". Everything else is everyday language.
- Sentence case everywhere, including buttons and headings. The wordmark ARGALI and the small `overline` labels are the only capitals.
- Numbers are in lei, written with a space as thousands separator ("1 282", "4 230") and no decimals unless the user typed them. The unit "lei" follows the number, smaller and in `ink-muted`.
- Address the user as "you"; the partner by name ("Mihai owes you 138"). Never "we".
- Say what happened with the amount in it: "Added 45 lei · Food", "Marked as settled", "Next week stays at 310 lei a day".
- Say over-the-limit in words: "16 over", "148 lei over today. It slips into your ghost balance." Never shame, never congratulate with emoji; the stamp "5 of 6 days under" is the only reward.
- No emoji, no exclamation marks.
- The daily limit changes only on the next Monday, once a week. Copy that touches it says "starts Mon 16 Nov", never "now".

## Visual foundations

- **Colour encodes status.** The colour block on Home is `block-ok` (blue) while today is within the limit and `block-over` (orange) when it is not. Orange always means over the limit; blue always means on track. The primary button is blue, never orange. Dark is the default theme; light is the option. Both use the same two block colours.
- **Never black on blue.** Text on a colour block is `on-block` (white). Numbers on blocks are huge and white.
- **One number, one action.** Each screen has one big number and one primary action. Everything else is quieter: a card, a line of text, an outline button.
- **Type.** Numbers and short headings are Big Shoulders Display 800 to 900 (`hero-number`, `week-number`, `amount-input`, `amount-row`, `wordmark`), always with tabular figures. All other text is Geist (`body`, `label`, `note`, `caption`). Nothing is smaller than 14px, and sizes follow the user's text-size setting.
- **Surfaces.** Cards are `card` on `page`, `radius-card`, no borders, no shadows, no divider lines between rows (spacing does the work). The one shadow is under the floating nav.
- **Shapes.** Anything tapped is a pill (`radius-pill`) or a 14px control. Bars and the ghost bar use `radius-bar`.
- **Spacing.** 16px phone gutter, 12 to 14px between stacked cards, 24px between cards on desktop. See `space-1` to `space-9`.
- **Layout.** Phone: colour block, then the week card, then cards stacked in one column, with the floating pill at the bottom. Cards are never a carousel. The week chart is always visible without scrolling on a 390 x 844 screen.
- **Motion.** The status pill flips on its horizontal axis (500ms) while the big number flaps: out in 380ms, in over 480ms with a 45ms stagger per digit. The nav pill collapses to icons on scroll. All of it stops under `prefers-reduced-motion`; state changes are then instant.
- **Imagery.** None. The product is numbers, bars and the mark.
- **Accessibility floor.** Text 14px or larger, 4.5:1 for text on its ground in both themes, 3:1 for control borders (`edge`), targets at least 44px, a visible 3px `ink` focus ring with a 2px gap (white on a colour block), every icon-only control labelled, status never by colour alone.

## Iconography

Icons are inline SVG, 24px, 2px stroke, round caps and joins, `currentColor`, no fill. They are used only for navigation (home, activity, insights, goals, shared), import (arrow into a tray), close, back and the view swap on the status pill. No emoji and no icon fonts. The Argali mark (a stylised argali horn curling around a point) sits beside the wordmark; use `assets/Logo` and see its README for which file goes on which ground.

## Using this system

Colours are semantic tokens with a dark and a light theme; the first theme (dark) is the fallback. Text tokens name the grounds they read on. Components live in `components/bundle.css` as `ar-*` classes on those tokens; each folder in `components/` has a live preview and a guideline. Desktop is specified in the Desktop section and previewed in `DesktopHome`, `DesktopAdd` and `DesktopShared`; flows and rules for states are in Patterns.
