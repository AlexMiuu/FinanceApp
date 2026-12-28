The colour block is the first thing on Home: one number, how much is left to spend today, in white on a solid colour that says whether the user is on track.

- Fill is `block-ok` while today is within the limit and `block-over` when it is not. Text and icons are `on-block`; never black on this block.
- One number per block, set in `hero-number`. Under it the unit "lei" in the same face at 28px. The line above is `label`.
- The status pill sits under the number on `block-scrim`. It shows "162 of 310 lei spent" and flips (rotateX) to the shared view; the number flaps in the same 380ms out / 480ms in sequence. Under reduced motion it swaps with no animation.
- The shared view adds diagonal hairline stripes (135deg, 2px every 12px) over the same colour, so the user can tell the two views apart without reading.
- The header holds the profile disc on the left (44px, `block-scrim`) and the mark with the wordmark on the right. A small white dot on the disc means Mihai owes something.
- Phone: full-bleed, no radius, 14px top and 20px side padding, 28px bottom. Desktop: a `radius-card` card, left aligned (see Desktop).
- Over the limit, say so in words ("Over your limit today", "344 of 310 lei spent"); colour never carries the status alone.
