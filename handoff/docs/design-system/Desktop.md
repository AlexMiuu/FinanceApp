# Desktop

Argali is mobile first. Desktop is the same product with the same tokens, copy and rules, laid out for a wide screen. It is not a stretched phone and it is not a different app.

## Breakpoints

| Width | Layout |
| --- | --- |
| under 640px | The phone layout, full width. The floating pill is the navigation. |
| 640 to 1023px | The phone layout in one centred column of at most 560px (`col-tablet`) on `page`. Floating pill stays. Add expense opens as a centred 560px sheet over a scrim instead of full screen. |
| 1024px and up | The desktop layout below. Sidebar replaces the pill. Content is at most 1120px (`content-max`). |

Text size, theme and reduced-motion settings apply at every width.

## Shell

- Left: `sidebar-w` (236px) with a `line` right edge. From the top: mark and wordmark, the six destinations (Home, Activity, Insights, Goals, Shared, Profile), then Add expense (primary) and Import expenses (outline), then the user at the bottom.
- Right: the content area with 28px top and `space-8` (36px) side padding. Screens that have a title use `wordmark`-style capitals at 44px ("Shared", "Activity"). Home has no title; the number is the title.
- Add expense is a 480px (`panel-w`) panel from the right over a dimmed page (see `DesktopAdd`).

## Home

Two rows, 24px apart. Row one is the colour block (7 columns) beside the week card (5). Row two is three equal cards: In your account, Ghost balance, and the goal (or, when sharing is active, Shared). The colour block keeps the number as the focus: 144px, left aligned, white, on blue or orange. The week card shows the Focus view: the picked day widens and shows its detail line.

## Shared

Two columns. Left: the owes number, who paid so far, Add a shared expense and Mark as settled. Right: the list of shared expenses.

## Pointer, keyboard, hover

- Everything that works by tap works by click and by keyboard. Tab order follows reading order: sidebar, then content.
- Hover only adds `tint` to things that are already controls (nav items, clickable cards). Hover never reveals information that a tap or focus would not.
- Week chart: arrow keys move between days; Enter or Space picks. The picked day's detail is always in the line above the chart, so nothing depends on a tooltip.
- N opens Add expense when focus is not in a text field. Escape closes the panel and any open menu. Enter submits Add when an amount is set.
- Focus ring is the same 3px `ink` ring on every surface.

## What does not change

Copy, colour meaning (blue on track, orange over), type, the ghost balance wording, Undo on every change, and the accessibility floor (14px text, 44px targets, 4.5:1) are identical on every width.
