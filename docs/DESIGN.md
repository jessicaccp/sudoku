# Visual design

Sudoku is an operate-mode interface: precision and restraint over expression. UI and accessibility requirements live in `docs/specs/0001-mvp.md#ui` and `docs/specs/0001-mvp.md#accessibility`; this document owns the exact implementation choices below, implemented in `src/ui/styles.css` and the components in `src/ui/`.

## Layout

- One centered column: header (`h1`, difficulty chooser, timer, pause, settings), board, action row and digit pad. The board and the controls share a `35rem` (560px) maximum width.
- The shell is `100dvh` tall with fluid spacing (`clamp`) that shrinks on short windows. The header wraps when needed so the title and difficulty chooser stay on the start side and the timer, pause and settings controls stay on the end side while fitting 320px.
- The board sizes to `min(100cqw, 100cqh)` inside the flexible board area, so it follows the smaller of the column width and the height left by the header, action row and digit pad. Cells scale with container query units.
- The shell floor is 320×400 CSS px (`20rem` by `25rem`) and the board floor is 220px (`13.75rem`). The full game fits without scrolling from 320×480 and at 640×400 (200% zoom of 1280×800); below those sizes the page scrolls instead of clipping controls or crushing the board.
- The digit pad sits below the board, in five columns on narrow screens (two rows) and nine columns from the `sm` breakpoint. The action row is a 4-column grid of icon-only buttons with translated accessible names and `lucide-react` icons at 18px and 1.8 stroke width.
- Control sizing follows the target minimum in `docs/specs/0001-mvp.md#accessibility`. Buttons and cells set `touch-action: manipulation` to avoid tap delay.
- Tooltips sit below their button, aligned to the start, center or end as space requires, with a `text` surface, `surface` text and a small gap padding that keeps the pointer hoverable. They show on hover and keyboard focus, remain visible while the pointer moves onto them, hide on Escape and on activation, and are `aria-hidden` because the button accessible name already carries the label.
- The settings panel is a non-modal disclosure anchored below the gear trigger, right aligned, with a `surface-raised` background, strong border, `1rem` padding, `0.5rem` radius, shadow, width `min(20rem, calc(100vw - 1rem))` and internal scrolling capped to the viewport. It holds native language and theme selects and four switch-styled checkbox inputs: a visually hidden checkbox next to a `2.5rem` track with a `1.25rem` knob, accent fill when checked, and a focus ring on the track. Selects and switches keep a 44px minimum height.
- The difficulty chooser is a disclosure anchored below its trigger, left aligned, with four action buttons; the current difficulty shows a check mark and `aria-current="true"`.
- Dialogs use native `<dialog>` with a raised surface, strong border, `1.25rem` padding, `0.5rem` radius, `0 1rem 2.5rem rgb(0 0 0 / 0.25)` shadow, `55%` black backdrop, width `min(32rem, calc(100vw - 2rem))`, max height `calc(100dvh - 2rem)` and internal scrolling. The shortcuts dialog focuses the dialog container so content opens at the top; the new-game confirmation focuses `Keep playing`. Both close on Escape and return focus to the previously focused control.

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

A conflict is announced through the polite live region after a 300ms debounce and cleared when it is resolved. High-contrast mode forces visible cell borders, keeps peer and same-digit outlines, replaces the selection ring with a system `Highlight` outline, and gives the settings switch track and checked state `CanvasText` and `Highlight` colors.

## App shell and metadata

- `public/icons/icon.svg` is the favicon and source for `icon-192.png` and `icon-512.png`; `public/icons/icon-maskable.svg` holds the same mark inside the maskable safe zone for `icon-maskable-512.png`, and `apple-touch-icon.png` is the 180px touch icon. The mark is a 3 by 3 grid of `#fcfcf9` strokes on `#171b1f` with the central cell filled solid in `#2063b0`, reusing the theme ink, surface and accent tokens; it stays legible at 16px and inside the maskable safe zone.
- The built `index.html` declares the web manifest (injected by the build), SVG favicon, Apple touch icon and Open Graph/Twitter metadata, with `og:url` and `og:image` pointing at the GitHub Pages path `https://jessicaccp.github.io/sudoku/`.
- The generated service worker precaches the app shell, hashed assets, manifest and icons, serves `index.html` for navigations and claims clients on update. Registration runs after `window.load` in production only, and a failed registration leaves the online app unaffected. All URLs stay relative (`base: "./"`) so the same build works at a domain root or under `/sudoku/`.
- Manifest `theme_color` and `background_color` use the light surface `#fcfcf9`; the runtime `theme-color` meta still follows the active theme.

## Motion and focus

- Transition implementation: background-color feedback at 140ms ease; under `prefers-reduced-motion: reduce` animation and transition durations become zero.
- Focus implementation: 2px focus token outline with 2px offset; cells draw the outline inside their bounds so it is not clipped by the board.
