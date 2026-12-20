# Visual design

Sudoku is an operate-mode interface: precision and restraint over expression. UI and accessibility requirements live in `docs/specs/0001-mvp.md#ui` and `docs/specs/0001-mvp.md#accessibility`; this document owns the exact implementation choices below, implemented in `src/ui/styles.css` and the components in `src/ui/`.

## Layout

- One centered column: header (`h1`, difficulty, timer, pause, menu), board, action row and digit pad. The board and the controls share a `35rem` (560px) maximum width.
- The shell is `100dvh` tall with fluid spacing (`clamp`) that shrinks on short windows. From the `sm` breakpoint the header is a single row; on narrow screens the title stays above the status row so the controls fit 320px.
- The board sizes to `min(100cqw, 100cqh)` inside the flexible board area, so it follows the smaller of the column width and the height left by the header, action row and digit pad. Cells scale with container query units.
- The shell floor is 320×400 CSS px (`20rem` by `25rem`) and the board floor is 220px (`13.75rem`). The full game fits without scrolling from 320×480 and at 640×400 (200% zoom of 1280×800); below those sizes the page scrolls instead of clipping controls or crushing the board.
- The digit pad sits below the board, in five columns on narrow screens (two rows) and nine columns from the `sm` breakpoint. The action row is a 4-column grid; its icon and label stack on narrow screens and sit side by side from the `sm` breakpoint.
- Control sizing follows the target minimum in `docs/specs/0001-mvp.md#accessibility`. Buttons and cells set `touch-action: manipulation` to avoid tap delay.
- Dialogs use native `<dialog>` with a raised surface, strong border, `1.25rem` padding, `0.5rem` radius, `0 1rem 2.5rem rgb(0 0 0 / 0.25)` shadow, `55%` black backdrop, width `min(32rem, calc(100vw - 2rem))`, max height `calc(100dvh - 2rem)` and internal scrolling. The shortcuts and settings dialogs focus the dialog container so content opens at the top and return focus to the previously focused control when closed.
- The settings dialog stacks a new-game difficulty select with its start button, language and theme radio groups, four board option checkboxes and the close action. Native inputs and the select keep a 44px minimum height and wrap on narrow widths.

## Color and type

- OKLCH CSS custom properties in `:root` and `:root[data-theme="dark"]` define surfaces, text, borders, accent, focus and cell-state colors. `@theme inline` maps them to Tailwind utilities, and `color-scheme` is set so form controls, scrollbars and dialogs match.
- Neutral surfaces, one blue accent. Palettes meet the contrast targets in `docs/specs/0001-mvp.md#accessibility`.
- System sans-serif stack with `font-variant-numeric: tabular-nums`, so the timer and digits do not shift while changing.
- `prefers-contrast: more` strengthens border and muted-text tokens.

## Board states

Given digits use the body text color at 650 weight; user digits use the accent-tinted `--user` color at 500 weight. State cues:

| State         | Cue                                                                     |
| ------------- | ----------------------------------------------------------------------- |
| Selected      | Selected surface plus a 2px inset accent ring                           |
| Peer          | Subtle peer surface plus a 1px inset border                             |
| Same digit    | Stronger same-digit surface plus a 1px inset accent ring                |
| Conflict      | Conflict surface, conflict text color and a wavy underline on the digit |
| Given vs user | Different color and font weight                                         |
| Notes         | 3x3 grid of small muted digits inside the empty cell                    |

The 3x3 boxes use 2px strong borders; inner cell borders are 1px. Overlays sit centered over the board frame with a raised surface. A paused game shows a paused overlay and marks the board `inert`. While a new puzzle generates, the board is inert and `aria-busy`, with a polite status overlay. A failed generation shows an alert overlay with a Try again action. A solved game shows a win panel with time, mistakes and Play again; the result is announced assertively and focus moves to Play again.

A conflict is announced through the polite live region after a 300ms debounce and cleared when it is resolved. High-contrast mode forces visible cell borders, keeps peer and same-digit outlines, and replaces the selection ring with a system `Highlight` outline.

## App shell and metadata

- `public/icons/icon.svg` is the favicon and source for `icon-192.png` and `icon-512.png`; `public/icons/icon-maskable.svg` holds the same mark inside the maskable safe zone for `icon-maskable-512.png`, and `apple-touch-icon.png` is the 180px touch icon. The mark is a 3 by 3 grid of `#fcfcf9` strokes on `#171b1f` with the central cell filled solid in `#2063b0`, reusing the theme ink, surface and accent tokens; it stays legible at 16px and inside the maskable safe zone.
- The built `index.html` declares the web manifest (injected by the build), SVG favicon, Apple touch icon and Open Graph/Twitter metadata, with `og:url` and `og:image` pointing at the GitHub Pages path `https://jessicaccp.github.io/sudoku/`.
- The generated service worker precaches the app shell, hashed assets, manifest and icons, serves `index.html` for navigations and claims clients on update. Registration runs after `window.load` in production only, and a failed registration leaves the online app unaffected. All URLs stay relative (`base: "./"`) so the same build works at a domain root or under `/sudoku/`.
- Manifest `theme_color` and `background_color` use the light surface `#fcfcf9`; the runtime `theme-color` meta still follows the active theme.

## Motion and focus

- Transition implementation: background-color feedback at 140ms ease; under `prefers-reduced-motion: reduce` animation and transition durations become zero.
- Focus implementation: 2px focus token outline with 2px offset; cells draw the outline inside their bounds so it is not clipped by the board.
