# Visual design

Sudoku is an operate-mode interface: precision and restraint over expression. UI and accessibility requirements live in `docs/specs/0001-mvp.md#ui` and `docs/specs/0001-mvp.md#accessibility`; this document owns the exact implementation choices below, implemented in `src/ui/styles.css` and the components in `src/ui/`.

## Layout

- One centered column: header (`h1`, difficulty chooser, timer, pause, theme toggle, settings), board, action row and digit pad. The board, action row and digit pad share one width (`--play-width`), capped at `35rem` (560px) and derived from the viewport height left after the header, action row and digit pad. The header spans the full column on narrow or short windows and narrows to the same play width from `40rem` wide and `36.5rem` tall, where its contents fit.
- The shell is `100dvh` tall with fluid spacing (`clamp`) that shrinks on short windows. The vertical shell padding is symmetric (`var(--shell-space)` at the top and bottom), so the header and digit pad sit the same distance from the page edges. The header is a 44px row matching the action row height and aligns its contents on a shared baseline, so the title, difficulty label, timer and icons bottom-align visually at every width. The title and difficulty chooser sit on the start side and the timer, pause, theme toggle and settings controls sit on the end side while fitting 320px. The timer uses the same 18px size as the icons at every width, and the title keeps a `1.25rem` minimum.
- The board fills the play width, which already accounts for the height left by the header, action row and digit pad. Its floor is 236px (`14.75rem`), the width needed by five 44px digit buttons in one row. Cells scale with container query units.
- The shell floor is 320×400 CSS px (`20rem` by `25rem`). The board, action row and digit pad keep the same width at every viewport. The full game fits without vertical scrolling from 320×480; at 640×400 (200% zoom of 1280×800) the aligned layout keeps that width floor and scrolls vertically by the small remainder, never horizontally. Below the shell floor the page scrolls instead of clipping controls or crushing the board.
- The digit pad sits below the board as centered flex rows: five digits on the first row and four centered on the second when the play width is below 428px, switching to one row of nine once the viewport is at least `40rem` wide and `38.5rem` tall. Buttons use a soft `surface-muted` fill without borders. The action row is a 4-column grid of borderless ghost buttons that keep visible translated labels next to `lucide-react` icons at 18px and 1.8 stroke width; icon and label stack when the play width is below `25.5rem` (408px) and sit inline above it. Pause, theme toggle and settings are the only icon-only controls, using conventional icons, translated accessible names and tooltips. Header controls keep a compact 28px target around their content and a 6px gap between icon buttons so pointer and focus feedback match the clickable area while leaving room for the header text at 320px, while the remaining controls keep the 44px target.
- Control sizing follows the target minimum in `docs/specs/0001-mvp.md#accessibility`. Buttons and cells set `touch-action: manipulation` to avoid tap delay.
- Tooltips on the icon-only pause, theme toggle and settings controls sit below their button, aligned to the start, center or end as space requires, with a `text` surface, `surface` text and a small gap padding that keeps the pointer hoverable. They show on hover and keyboard focus, remain visible while the pointer moves onto them, hide on Escape and on activation, and are `aria-hidden` because the button accessible name already carries the label. Action row buttons carry their visible label and need no tooltip.
- The settings panel is a non-modal disclosure anchored below the gear trigger, right aligned, with a `surface-raised` background, `0.5rem` padding, `0.5rem` radius, shadow, width `min(18rem, calc(100vw - 1rem))` and internal scrolling capped to the viewport. It holds a language segmented control with two equal buttons and four switch-styled checkbox inputs: a visually hidden checkbox next to a `2.25rem` by `1.25rem` track with a `0.875rem` knob, accent fill when checked, and a focus ring on the track. Section captions use `0.75rem` semibold muted text with `0.25rem` below, interactive controls in the panel keep a 36px minimum height, and sections use `1rem` above the language group and `1.25rem` above the board options. When installation is available, an Install app action with a download icon sits above the language group. It triggers the browser install prompt when offered, opens a compact Add to Home Screen instructions dialog on iOS, and stays hidden when the app runs in standalone mode. A footer in muted `0.75rem` text, with no divider, shows the author credit and an underlined external link to the GitHub project.
- The difficulty chooser is a disclosure anchored below its trigger, left aligned, with four compact 36px action buttons; the current difficulty shows a check mark and `aria-current="true"`.
- Dialogs use native `<dialog>` with a raised surface, `0.5rem` radius, `0 1rem 2.5rem rgb(0 0 0 / 0.25)` shadow, `55%` black backdrop, `0.75rem` padding, width `min(20rem, calc(100vw - 1rem))`, max height `calc(100dvh - 2rem)` and internal scrolling, with no border and compact buttons. All dialogs close on Escape and return focus to the previously focused control. The shortcuts dialog focuses the dialog container so content opens at the top, aligns its icon close control with the `0.75rem` top and right padding, and aligns every key and action in one shared two-column grid with single-line labels. The new-game confirmation puts the conflict-colored destructive action on the left, `Keep playing` (or `Continuar`) on the right, and focuses the cancel action initially.

## Color and type

- OKLCH CSS custom properties in `:root` and `:root[data-theme="dark"]` define surfaces, text, borders, accent, focus and cell-state colors. `@theme inline` maps them to Tailwind utilities, and `color-scheme` is set so form controls, scrollbars and dialogs match.
- Neutral surfaces, one blue accent. Palettes meet the contrast targets in `docs/specs/0001-mvp.md#accessibility`.
- System sans-serif stack with `font-variant-numeric: tabular-nums`, so the timer and digits do not shift while changing.
- Type scale: the page title scales as `clamp(1.25rem, 5vw, 1.875rem)`, bold and tight-tracked so it leads the hierarchy while fitting 320px. Difficulty and action labels are `0.875rem`, timer text is `1.125rem` in the muted token, and digit pad numerals are `1.125rem`.
- `prefers-contrast: more` strengthens border and muted-text tokens.

## Board states

Given digits use the body text color at 650 weight; user digits use the accent-tinted `--user` color at 500 weight. State cues:

| State         | Cue                                                                     |
| ------------- | ----------------------------------------------------------------------- |
| Selected      | Selected surface plus a 1px accent border                               |
| Peer          | Subtle peer surface                                                     |
| Same digit    | Stronger same-digit surface plus a 1px accent border                    |
| Conflict      | Conflict surface, conflict text color and a wavy underline on the digit |
| Given vs user | Different color and font weight                                         |
| Notes         | 3x3 grid of small muted digits inside the empty cell                    |

Every grid line is 1px, including the strong outer border that follows the board `0.5rem` radius; 3x3 box separators use the strong border color and inner lines use the regular border color, and cell highlights draw on the cell border instead of an inset ring. Overlays sit centered over the board frame with a raised surface. A paused game shows a paused overlay that mutes the whole board and marks the board `inert`; clicking the game outside an enabled control resumes it, and clicking outside the game column pauses a playing game. While a new puzzle generates, the board is inert and `aria-busy`, with a polite status overlay. A failed generation shows an alert overlay with a Try again action. A solved game shows a win panel with time, mistakes and a soft-filled Play again action; the result is announced assertively and focus moves to Play again, replacing the outline with an accent fill while focused.

A conflict is announced through the polite live region after a 300ms debounce and cleared when it is resolved. High-contrast mode forces visible cell borders, keeps peer and same-digit outlines, replaces the selection border with a system `Highlight` outline, and gives the settings switch track and checked state `CanvasText` and `Highlight` colors.

## App shell and metadata

- `public/icons/icon.svg` is the favicon and source for `icon-192.png` and `icon-512.png`; `public/icons/icon-maskable.svg` holds the same mark inside the maskable safe zone for `icon-maskable-512.png`, and `apple-touch-icon.png` is the 180px touch icon. The mark is a 3 by 3 grid of `#fcfcf9` strokes on `#171b1f` with the central cell filled solid in `#2063b0`, reusing the theme ink, surface and accent tokens; it stays legible at 16px and inside the maskable safe zone.
- The built `index.html` declares the web manifest (injected by the build), SVG favicon, Apple touch icon and Open Graph/Twitter metadata, with `og:url` and `og:image` pointing at the GitHub Pages path `https://jessicaccp.github.io/sudoku/`.
- The generated service worker precaches the app shell, hashed assets, manifest and icons, serves `index.html` for navigations and claims clients on update. Registration runs after `window.load` in production only, and a failed registration leaves the online app unaffected. All URLs stay relative (`base: "./"`) so the same build works at a domain root or under `/sudoku/`.
- Manifest `theme_color` and `background_color` use the light surface `#fcfcf9`; the runtime `theme-color` meta still follows the active theme.

## Motion and focus

- Transition implementation: background-color feedback at 140ms ease; under `prefers-reduced-motion: reduce` animation and transition durations become zero.
- Focus implementation: 2px focus token outline with 2px offset; cells draw the outline inside their bounds so it is not clipped by the board. The win panel Play again action uses an accent fill instead of an outline while focused.
