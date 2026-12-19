# Visual design

Sudoku is an operate-mode interface: precision and restraint over expression. Decisions below are
implemented in `src/ui/styles.css` and the components in `src/ui/`.

## Layout

- One centered column: header (`h1`, difficulty, timer, pause, menu), board, action row and digit
  pad. The board and the controls share a `35rem` (560px) maximum width.
- Vertical padding and gaps shrink at narrow widths so the 320px viewport fits without scrolling.
- The board is a square sized from its container width; cells scale with container query units.
- The digit pad sits below the board, in five columns on narrow screens (two rows) and nine columns
  from the `sm` breakpoint. The action row is a 4-column grid; its icon and label stack on narrow
  screens and sit side by side from the `sm` breakpoint.
- Every control has a minimum 44px target height and width.

## Color and type

- OKLCH CSS custom properties in `:root` and `:root[data-theme="dark"]` define surfaces, text,
  borders, accent, focus and cell-state colors. `@theme inline` maps them to Tailwind utilities.
- Neutral surfaces, one blue accent. Light and dark palettes keep text at 4.5:1 or better and
  focus rings visible against both the cell and the page.
- System sans-serif stack with `font-variant-numeric: tabular-nums`, so the timer and digits do not
  shift while changing.
- `prefers-contrast: more` strengthens border and muted-text tokens.

## Board states

Given digits use the body text color at 650 weight; user digits use the accent-tinted `--user`
color at 500 weight. Every state combines color with a second cue:

| State         | Cue                                                                     |
| ------------- | ----------------------------------------------------------------------- |
| Selected      | Selected surface plus a 2px inset accent ring                           |
| Peer          | Subtle peer surface plus a 1px inset border                             |
| Same digit    | Stronger same-digit surface plus a 1px inset accent ring                |
| Conflict      | Conflict surface, conflict text color and a wavy underline on the digit |
| Given vs user | Different color and font weight                                         |
| Notes         | 3x3 grid of small muted digits inside the empty cell                    |

The 3x3 boxes use 2px strong borders; inner cell borders are 1px. A paused game shows a centered
surface overlay and marks the board `inert`.

High-contrast mode forces visible cell borders and replaces the selection ring with a system
`Highlight` outline.

## Motion and focus

- Only background-color feedback transitions, at 140ms ease. `prefers-reduced-motion: reduce`
  collapses all animation and transition durations.
- Focus uses a 2px focus token outline with 2px offset; cells draw the outline inside their bounds
  so it is not clipped by the board.
