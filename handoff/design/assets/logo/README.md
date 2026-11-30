The Argali mark: a single-stroke spiral drawn with one 8-unit line. Pair it with the wordmark ARGALI (`wordmark`, Big Shoulders Display 800, 0.07em tracking, capitals) at 26px with a 9px gap, mark on the left.

- `argali-mark-white.svg` is a single-ink white mark (#ffffff). Use it on the colour blocks (`block-ok`, `block-over`) and on `page` in the dark theme.
- `argali-mark-ink.svg` is a single-ink mark in #0e1a24. Use it on `page` and `card` in the light theme.
- The files are drawn in one fixed colour because an image cannot inherit `currentColor`. In markup that needs the mark to follow the theme, use the inline SVG in the components (`ColourBlock`, `Navigation`), which uses `currentColor`.
- Sizes: 26px beside the wordmark in a header, 28px in the desktop sidebar. Keep a clear space of half the mark's width. Do not recolour it to `accent` or `ghost`, rotate it or put it on a photo.
