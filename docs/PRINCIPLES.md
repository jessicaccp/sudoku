# Principles and review protocol

This document is the working agreement for the project. It collects the rules that apply to
every change and links the detailed sources instead of repeating them. A change is ready only
when it follows these principles, matches the specification, passes verification and has been
reviewed.

## Sources of truth

| Subject                                                                    | Document                           |
| -------------------------------------------------------------------------- | ---------------------------------- |
| Scope, architecture, engineering standards, accessibility, security, steps | `docs/specs/0001-mvp.md`           |
| Visual design, tokens, board states, motion and focus                      | `docs/DESIGN.md`                   |
| Library evaluation, package metrics and integration notes                  | `docs/research/react-libraries.md` |
| Review gates, dependency policy and working principles                     | this document                      |
| Pull request checks                                                        | `.github/pull_request_template.md` |

When a decision changes a rule in one of these documents, update that document in the same
change. Do not leave a contradiction between code, specification and working principles.

## Product constraints

- Sudoku is a static, offline-capable PWA with no backend, accounts, analytics or third-party
  requests. Deploy target is GitHub Pages.
- Stack: React 19, Vite, strict TypeScript, Tailwind CSS v4, Biome, Vitest, fast-check, Testing
  Library, Playwright, axe-core and `vite-plugin-pwa`.
- Languages: English (default) and Brazilian Portuguese. Themes: system, light and dark.
- Supported viewports: mobile from 320px wide and desktop up to 1280px, plus 200% zoom, with no
  horizontal scrolling and no clipped text.
- Follow the steps and scope in `docs/specs/0001-mvp.md`. Do not add out-of-scope features
  without an explicit decision.

## Architecture and layers

Dependencies point inward and each concern stays in its layer:

- `domain`: pure Sudoku rules, candidate masks, solver, generator and rater. No React, DOM,
  browser APIs, storage or other layers.
- `game`: pure reducer, history, timer, win condition and serialization. Depends on `domain`.
- `i18n`: dictionaries, locale resolution, translation and formatting. Pure and framework
  independent.
- `storage`: localStorage and URL adapters, including trust-boundary parsing. Depends on
  `domain`, `game` and `i18n`.
- `worker`: puzzle generation protocol. Depends on `domain` and `game`.
- `ui`: React components, hooks, providers, styling and browser detection. May use lower layers
  but lower layers never import `ui`, React or browser APIs.

Rules that follow from the boundaries:

- All state changes go through the game reducer. Do not mirror or mutate game state in
  components.
- Persistence lives only in `storage`. No other layer, component or hook calls `localStorage`
  or `sessionStorage` directly; Biome enforces this for `src/ui`.
- Every visible string, ARIA label, live message, document title and formatted number or time
  comes from `i18n` and `Intl`. No mixed-language views.
- UI consumes domain and game helpers instead of reimplementing rules.
- Biome layer overrides in `biome.json` are part of the contract. Do not weaken them to make a
  change pass.

## Code and simplicity

- Write the smallest code that works. Simple is better than clever.
- No speculative abstraction: no interface with one implementation, no factory for one product,
  no configuration for a value that never changes and no boilerplate for future needs.
- Extract a shared helper on its second real use. Before creating a helper, look for an existing
  equivalent in the repository.
- One concept has one name in code, state, storage and UI. Use full words, not abbreviations:
  `column`, not `col`; `purchase_order`, not `po`. Established Sudoku terms (`row`, `column`,
  `box`, `grid`, `cell`, `digit`, `note`, `peer`) are allowed.
- Components use PascalCase, hooks start with `use`, predicates start with `is`, `has` or `can`,
  functions start with verbs, booleans are positive and names describe intent. Avoid generic
  names such as `data`, `item` or `value` when a specific name exists.
- Type signatures declare parameters and return types explicitly. Let inference handle local
  variables. Use JSDoc or docstrings only on public or non-obvious APIs.
- Comments explain only the why: a counterintuitive decision, an invariant or a trap. Maximum
  one or two lines. Never narrate the code, record a process, leave a `TODO` without a tracked
  action, or keep commented-out code.
- Keep domain logic free of side effects. Isolate network, storage, clock and filesystem access
  at the edges.
- Validate shape, type and bounds at every trust boundary (localStorage, URL parameters, worker
  messages, external input). Parse once into typed state instead of validating defensively
  everywhere. Errors must be actionable; never swallow an exception silently unless it is a
  documented best-effort storage read or write.
- Never simplify away input validation, security, basic accessibility or data-loss prevention.
- Repository content is written in English: code, comments, documentation, tests and commits.
  Do not expose tooling or process in the repository, do not use a real person's name in
  examples and never commit credentials, `.env` files or raw data.
- Prefer commas and periods in prose. Avoid em dashes in authored text.

## Dependency policy

Prefer a maintained, well-adopted library over hand-written code when it replaces real
complexity and fits the project constraints. Do not add a dependency for a small problem the
platform already solves, and do not install a library before the feature that needs it exists.

Before adding or upgrading a runtime dependency:

1. Check official documentation, package registry metadata and repository activity, including
   React 19 compatibility, TypeScript types, ESM and tree-shaking support.
2. Confirm it works offline and under the strict Content-Security-Policy, with no runtime
   network request, telemetry or inline script requirement.
3. Confirm a permissive license (MIT, ISC or Apache-2.0), no known security issue and a clean
   `pnpm audit`.
4. Keep the import inside `src/ui` unless a lower-layer exception is documented. Lower layers
   must stay React and browser free.
5. Prefer native platform features first: native `<dialog>`, native inputs, `Intl` and
   `prefers-*` media queries. Choose one headless foundation and do not mix several.
6. Record the decision and evidence in `docs/research/`, compare the production build size, run
   `pnpm verify` and `pnpm test:e2e`, and update `docs/specs/0001-mvp.md` when the dependency
   changes a stated rule.

Current recommendations from the 2026-12-19 evaluation, not installed yet:

- Icons: `lucide-react` is the recommended choice for the next UI change that touches the
  button icons because it renders inline SVG components, is tree-shakable, typed and actively
  released under ISC. `@tabler/icons-react` is the fallback if a glyph is missing. The current
  seven hand-written icons in `src/ui/icons.tsx` remain until then. Adopting the package
  requires amending the spec line about icon libraries and keeping `aria-hidden` on decorative
  icons and translated labels on buttons.
- Class names: use `cn` (shadcn's zero-dependency replacement for `clsx` plus
  `tailwind-merge`, with Tailwind v4 support), or the more established `clsx` plus
  `tailwind-merge` pair. Add `class-variance-authority` only when component variants multiply.
- Headless components: do not install one now. If a complex widget is needed later, evaluate
  `@base-ui/react` first, then `react-aria-components` for deeper screen-reader behavior or
  `radix-ui` for the longest track record. Mixing foundations is not allowed.
- Hooks: use `usehooks-ts` selectively for generic browser hooks. Never use its
  `useLocalStorage` hook for settings or saves because persistence must stay in `src/storage`.
- Keyboard shortcuts: consider `react-hotkeys-hook` for global shortcuts when step 6 is
  implemented; `tinykeys` is the minimal alternative. Grid roving focus and cell-level keys
  stay in the board component.
- Not for this MVP: `motion`, state stores (`zustand`, `jotai`), form or schema libraries, i18n
  runtimes, date libraries, styled component kits and a router. Revisit only with a concrete
  requirement and a spec update.

Detailed comparisons, download counts, versions, licenses and primary source links are in
`docs/research/react-libraries.md`.

## Design, localization and accessibility

`docs/DESIGN.md` owns the visual decisions. The principles that apply to every UI change are:

- Operate-mode restraint: neutral surfaces, one accent color, OKLCH tokens in both themes and
  system or self-hosted variable typography with tabular numerals.
- State never relies on color alone. Selected, peer, same-digit, conflict, given, user and notes
  states each combine color with a shape, weight, border or text cue.
- Every interactive target is at least 44px in both dimensions, including at 320px width and
  200% zoom.
- Motion is limited to short state feedback of 120 to 200 ms and is disabled under
  `prefers-reduced-motion: reduce`. Respect `prefers-color-scheme`, `prefers-contrast` and
  `forced-colors`.
- Use semantic landmarks, one `role="grid"` with rows and gridcells, roving tabindex, native
  buttons and inputs, and native `<dialog>` with initial focus, focus trap and focus return.
- Provide a polite live region for conflict and language changes and an assertive region only
  for a win. Debounce announcements so rapid input is not noisy.
- Meet WCAG 2.2 AA: 4.5:1 for text, 3:1 for non-text indicators and focus rings against adjacent
  colors, in both themes and both languages.
- Localization is typed and complete: every key exists in both dictionaries with identical
  placeholders, all ARIA labels and titles are translated, `<html lang>` matches the active
  locale and switching language keeps the current game without reloading.
- Theme and language apply before first paint through `public/theme-init.js` without inline
  scripts, keeping the strict CSP intact.
- Settings use native controls and stay keyboard reachable. The timer can be paused and never
  ends the game, so there is no timing trap.
- Persist only what the spec defines, under versioned keys, debounced where required. Invalid or
  outdated saves are discarded silently at the storage boundary.

## Testing and verification

This section is normative for verification; `AGENTS.md` and the pull request template summarize
it. Every code change ends with:

1. `pnpm format` when files changed, then `pnpm verify` (Biome check, TypeScript typecheck,
   Vitest unit tests and production build).
2. `pnpm test:e2e` for UI changes and any change that affects the built site, security or PWA.
3. A browser check for UI changes at 320px, 768px and 1280px widths, 200% zoom, both themes and
   both languages, plus screenshots where visual decisions changed.
4. `pnpm audit` after adding or upgrading dependencies.
5. A final `git status` and diff check for stray files, debug code, credentials or accidental
   reformatting.

Testing rules:

- New non-trivial logic starts with a failing test that fails for the right reason (red), then
  the implementation makes it pass (green).
- A bug fix includes a regression test that fails before the fix.
- New behavior is tested at the lowest layer that owns it. Pure domain, game and i18n logic is
  tested in Node; UI behavior is tested with Testing Library; user flows are tested with
  Playwright.
- Do not weaken an existing assertion to make a test pass. When behavior changes, update the
  behavior test in the same change.
- Property tests cover domain invariants such as unique solutions, seed determinism, givens
  subset of the solution and difficulty tier.
- Automated checks complement, never replace, the keyboard and screen-reader pass.

## Mandatory review protocol

Every non-trivial change gets a review before it is committed or reported, not only at the end
of a milestone. A change is reviewed on these axes:

1. **Spec axis**: does the change implement the requested behavior and acceptance criteria? Is
   anything missing, overbuilt or out of scope? Does it follow the current step in
   `docs/specs/0001-mvp.md`?
2. **Principles and standards axis**: does it respect layer boundaries, naming, simplicity,
   comment rules, trust boundaries, i18n, theme, accessibility and the visual decisions in
   `docs/DESIGN.md`? Does it avoid duplicated rules and speculative abstractions?
3. **Dependency axis**: if a dependency was added or changed, is the evidence recorded in
   `docs/research/`, does it meet the dependency policy, is the license compatible, is the
   bundle impact checked and is the spec updated?
4. **Verification axis**: are the required commands green, are browser checks done for UI
   changes and are new tests present without weakened assertions?
5. **Diff axis**: are there stray files, debug logs, credentials, raw data, unrequested
   reformatting, dead code or committed artifacts?

Review outcomes:

- Fix blocking findings before committing. Do not proceed with known correctness, security,
  accessibility, data-loss or rule violations.
- Record accepted non-blocking findings as tracked follow-ups in the project notes or an issue,
  with the reason they are accepted. Never hide them.
- Present the review summary and verification evidence when reporting the change. Include
  `pnpm verify`, `pnpm test:e2e` when applicable and any browser checks performed.
- For every pull request, complete `.github/pull_request_template.md`; the checklist mirrors
  this protocol.
- This protocol is a project convention. `AGENTS.md` states the working agreement,
  `.github/pull_request_template.md` records the checks for every pull request and CI enforcement
  is planned in step 10 of the spec. Until CI exists, the local gates and the completed pull
  request checklist are the enforcement, and the review applies to every change, including
  changes written in a hurry or late in a milestone.

## Commit hygiene

- Use Conventional Commits in English with one line: `feat:`, `fix(scope):`, `refactor:`,
  `docs:`, `test:` or `chore:`. No multi-paragraph body.
- One responsibility per commit. Do not mix unrelated refactors, formatting and behavior
  changes.
- Never commit credentials, `.env` files, raw data or generated artifacts. Check `git status`
  before committing.
- A reading, review or discussion task produces no commit.
