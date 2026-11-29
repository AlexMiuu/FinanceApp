Navigation is the floating pill on phone and tablet, and a sidebar from 1024px.

- Pill: Home, Activity, a round plus, Insights, Goals. `nav-glass` with a 16px blur and `shadow-nav`, 16px above the bottom edge, centred. Items are 68 x 56 (labels 14px); the current one has `tint` and bold. The plus is `block-ok`, 56px.
- On scroll down the pill collapses to icons (50px items) and expands again on scroll up or at the top.
- Shared is not a tab: it opens from the profile disc on Home (or from the Shared card when nothing is shared yet).
- The plus opens Add expense. It never navigates away from the screen the user is on; closing returns there.
- Sidebar (desktop): `ar-lock` mark and name, six items (48px, pill shaped, current item filled `ink` with `page` text), then Add expense (primary) and Import expenses (outline), and the profile at the bottom. The pill is hidden from 1024px.
- Provide `aria-current="page"` on the current item and a label on every icon-only state.
