# React library evaluation

Date of snapshot: 2026-12-19.

This note compares maintained React libraries that could replace hand-written code in this project. The goal is to reuse proven components, icons, hooks and utilities where they fit, without adding runtime weight or breaking the constraints in `docs/specs/0001-mvp.md`.

## Scope and constraints

This evaluation uses the constraints owned by `docs/specs/0001-mvp.md` (Goal, Assumptions, Stack, Architecture, Security and privacy) and does not restate them. Adoption follows the dependency policy in `docs/PRINCIPLES.md`.

The spec stack defers icon, class composition, headless widget and hook dependencies to the dependency policy in `docs/PRINCIPLES.md#dependency-policy`; this note records the evaluation evidence behind the current recommendations. Lucide renders inline SVG and makes no network requests.

## How the numbers were collected

- Package versions and licenses come from the npm registry (`https://registry.npmjs.org/<package>/latest`).
- Latest publish dates come from the npm registry packument (`time[dist-tags.latest]`).
- Weekly downloads come from the npm downloads API for `2026-12-12` through `2026-12-18` (`https://api.npmjs.org/downloads/point/last-week/<package>`).
- Repository stars and last push time come from the GitHub REST API (`https://api.github.com/repos/<owner>/<repo>`) on 2026-12-19.
- React compatibility comes from each package's declared `peerDependencies`.
- Documentation claims are linked to the official project pages listed at the end of this note.

Download counts include CI and automated installs. They are an adoption signal, not a quality score. All dates, versions and download numbers below are a snapshot and will change.

## Recommendations at a glance

| Area                      | Recommendation                                                        | Reason                                                                                                              | Caveat                                                                                                                 |
| ------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Icons                     | Adopt `lucide-react` for the next icon change                         | Inline SVG components, tree-shakable, typed props, React 19 support, active releases, ISC license                   | Adopted in 1.94.0 for the icon-only controls; replaces `src/ui/icons.tsx`                                              |
| Class composition         | Adopt `cn`                                                            | Conditional class joining plus Tailwind conflict resolution in one zero-dependency package with Tailwind v4 support | Young package (first release September 2026); `clsx` + `tailwind-merge` is the conservative fallback                   |
| Headless components       | No install now; choose `@base-ui/react` if a complex widget is needed | Unstyled, WAI-ARIA focused, React 17+, MIT, active, supported by shadcn/ui                                          | Native `<dialog>` and native inputs already cover the settings panel, difficulty chooser and confirmation dialog       |
| Generic hooks             | Adopt `usehooks-ts` selectively                                       | TypeScript-first hook collection, tree-shakable, React 19 support, active repository                                | Latest npm release is February 2025; package metadata lists `lodash.debounce` as a dependency                          |
| Keyboard shortcuts        | Adopt `react-hotkeys-hook` for global shortcuts                       | Small React hook with modifier and chord handling, active, zero dependencies; adopted in step 6 (5.4.0)             | Keep grid roving focus and cell key handling in our own components; `mod` resolves to Meta on macOS and Ctrl elsewhere |
| Animation                 | Do not add `motion` now                                               | The spec allows only 120 to 200 ms state feedback, which CSS already handles                                        | Revisit only if complex layout or gesture animation is introduced                                                      |
| State, forms, i18n, dates | Keep current code                                                     | The reducer, typed dictionaries, `Intl` and small parsers are already the right size                                | Revisit if the scope grows beyond two locales and one form                                                             |

## Delivery step decisions

Step 6 (interactions) evaluated the areas above before writing code. The decisions below apply to that step:

| Area                                           | Decision                   | Reason                                                                                                                                                                                                   |
| ---------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Icons                                          | Defer `lucide-react`       | The step did not change the icon set; the seven hand-written SVGs in `src/ui/icons.tsx` cover the existing controls.                                                                                     |
| Class composition                              | Defer `cn`                 | `ControlButton` gained static classes and a `ref` prop; no call site needs conditional merging yet.                                                                                                      |
| Headless components                            | Defer Base UI              | Shortcut help uses native `<dialog>`, matching the settings dialog requirement, with local focus handling covered by tests.                                                                              |
| Generic hooks                                  | Defer `usehooks-ts`        | No generic hook was needed; timer and blur handling in step 7 is the next possible use.                                                                                                                  |
| Keyboard shortcuts                             | Adopt `react-hotkeys-hook` | MIT, zero runtime dependencies, React peer `>=16.8.0`, supports `mod`, `useKey`, `ignoreModifiers`, `ignoreEventWhen` and scoping. Installed 5.4.0; plain `pnpm audit` reports no known vulnerabilities. |
| Animation, state, forms, i18n and date helpers | Keep current code          | The step uses CSS transitions already covered by `prefers-reduced-motion`; no new requirement justified another runtime.                                                                                 |

Global shortcuts live in `src/ui/use-game-shortcuts.ts`: `useHotkeys` runs with `useKey: true`, ignores repeated key events and disables all shortcuts while the shortcuts dialog is open. Grid arrows, Enter and Space stay local to `src/ui/Board.tsx` so roving tabindex moves with the focused cell.

Dependency evidence for `react-hotkeys-hook` 5.4.0: MIT license with the package `LICENSE`, zero runtime dependencies, React and React DOM peer `>=16.8.0`, TypeScript declarations at `packages/react-hotkeys-hook/dist/index.d.ts`, ESM (`type` is `module`) with `sideEffects: false`, and an import confined to `src/ui/use-game-shortcuts.ts`. The distributed `index.js` contains no `fetch`, `XMLHttpRequest`, `WebSocket`, `new Function` or `eval` use, so it needs no network, telemetry or inline script and works under the strict CSP. `pnpm audit` reports no known vulnerabilities. Production build from `pnpm build`: JavaScript 252.04 kB raw and 79.16 kB gzip (241.14 kB and 75.77 kB at the previous commit), CSS 18.94 kB raw and 4.83 kB gzip (18.17 kB and 4.63 kB at the previous commit), HTML 1.07 kB raw and 0.48 kB gzip unchanged; the delta includes the shortcuts dialog, board navigation styles and hook code, not the library alone.

Step 7 (lifecycle and settings) evaluated the areas above before writing code and added no runtime dependency:

| Area                                           | Decision                  | Reason                                                                                                                                              |
| ---------------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Icons                                          | Defer `lucide-react`      | The step adds no new icon; the menu, pause and play controls reuse the hand-written SVGs in `src/ui/icons.tsx`.                                     |
| Class composition                              | Defer `cn`                | New components use static classes and conditional class arrays in `Board.tsx`; no call site needs Tailwind conflict resolution.                     |
| Headless components                            | Defer Base UI             | Native `<dialog>`, select, radio and checkbox controls cover the settings flow with focus handling covered by tests.                                |
| Generic hooks                                  | Defer `usehooks-ts`       | Timer, persistence and worker lifecycle hooks are app-specific and small; a generic collection would not replace them.                              |
| Keyboard shortcuts                             | Keep `react-hotkeys-hook` | Step 7 only adds the settings-open and generation scoping to the existing shortcut hook; no new shortcut library API is needed.                     |
| Animation, state, forms, i18n and date helpers | Keep current code         | Overlays and dialogs use CSS already covered by `prefers-reduced-motion`; the reducer, typed dictionaries, `Intl` and local parsers cover the step. |

Production build from `pnpm build` after step 7: main JavaScript 260.06 kB raw and 80.58 kB gzip, worker chunk 7.34 kB raw and 2.95 kB gzip (new), CSS 19.48 kB raw and 4.95 kB gzip (18.94 kB and 4.83 kB at step 6), HTML 1.07 kB raw and 0.48 kB gzip unchanged. `pnpm audit` reports no known vulnerabilities.

Step 8 (accessibility) evaluated the areas above before writing code and added no runtime dependency:

| Area                                           | Decision                               | Reason                                                                                                                                                                     |
| ---------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Icons, class composition and headless UI       | Defer `lucide-react`, `cn` and Base UI | The step adds no icon or widget; native `<dialog>`, native inputs and existing SVG controls cover the audit and keyboard run-through.                                      |
| Generic hooks                                  | Defer `usehooks-ts`                    | The conflict announcement debounce is a small local hook in `src/ui/use-conflict-announcement.ts`; no generic debounce helper is needed elsewhere.                         |
| Keyboard shortcuts                             | Keep `react-hotkeys-hook`              | The keyboard run-through exercises the existing bindings; no shortcut behavior changed.                                                                                    |
| Accessibility testing                          | Keep `@axe-core/playwright`            | Already a dev dependency from the scaffold; no production bundle impact. The accessibility suite scans the board and both dialogs in four theme and language combinations. |
| Animation, state, forms, i18n and date helpers | Keep current code                      | Forced-colors outlines, reduced motion and the polite live region reuse existing CSS, `LocaleProvider` and `Intl`.                                                         |

Production build from `pnpm build` after step 8: main JavaScript 260.75 kB raw and 80.79 kB gzip (260.06 kB and 80.58 kB at step 7), worker chunk 7.34 kB raw and 2.95 kB gzip unchanged, CSS 19.65 kB raw and 4.99 kB gzip (19.48 kB and 4.95 kB at step 7), HTML 1.07 kB raw and 0.48 kB gzip unchanged. `pnpm audit` reports no known vulnerabilities.

Step 9 (PWA and polish) evaluated the areas above and adopted one build-time dependency:

| Area                                                        | Decision                                              | Reason                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Offline shell and PWA build                                 | Adopt `vite-plugin-pwa` 2.0.0 (devDependency)         | MIT license, peer Vite `^3` to `^8` (satisfied by Vite 8.4.4), Node engine `>=20.19.0` (satisfied by Node 22), emits a same-origin manifest and Workbox service worker at build time, so `manifest-src 'self'` and `worker-src 'self'` still hold and no hand-written service worker stays in the codebase. |
| PWA icons                                                   | Generate from two checked-in SVGs                     | `@vite-pwa/assets-generator` is an optional peer and not required; `public/icons/icon.svg` and `icon-maskable.svg` plus `rsvg-convert` produce the 192, 512, maskable 512 and 180px touch PNGs, keeping the dependency surface at one package.                                                              |
| UI libraries and hooks                                      | Defer `lucide-react`, `cn`, Base UI and `usehooks-ts` | Step 9 adds no icon, widget, class conflict or generic hook; the app shell metadata and SW registration use existing components and browser APIs.                                                                                                                                                           |
| Keyboard shortcuts, animation, state, forms, i18n and dates | Keep current code                                     | No shortcut, animation, reducer, form, dictionary or date behavior changed; the PWA work reuses the existing CSP, `theme-color` and close handling.                                                                                                                                                         |

`vite-plugin-pwa` is build-time only. Its generated `sw.js` loads a hashed `workbox-*.js` chunk, so the production build now also emits `manifest.webmanifest` (0.49 kB), `sw.js` (1.5 kB raw, 894 B gzip), `workbox-*.js` (15 kB raw, 5.2 kB gzip), and 11 precache entries (284.59 KiB). The plugin's default `injectRegister: "auto"` is disabled because the strict CSP and the security e2e assertion forbid inline scripts; `src/main.tsx` registers `./sw.js` after `window.load` in production only, and `workbox.clientsClaim` and `skipWaiting` keep the first visit controlled without a second reload. Manifest icons are precached by the default `includeManifestIcons`, `includeAssets` adds the SVG favicon and Apple touch icon, and `globPatterns` covers JavaScript, CSS and HTML, so the precache holds 11 entries without duplicating manifest entries. The plugin metadata read during evaluation showed defaults `registerType: "prompt"`, `filename: "sw.js"`, `navigateFallback: "index.html"` and scope derived from `base: "./"`; the build was checked under both the root path and a `/sudoku/` mount for offline reload.

The plugin pulls `workbox-build` 7.4.1, whose default `glob` 11 tree carried four moderate advisories; `pnpm-workspace.yaml` overrides `workbox-build>glob` to `15.0.9` (pnpm 11 reads overrides from `pnpm-workspace.yaml` and records `minimumReleaseAgeExclude` for `glob@15.0.9` and `minimatch@11.0.19`), and `pnpm build` was re-run with the overridden tree before measuring. Production build from `pnpm build` after step 9 with the current icon: main JavaScript 260.91 kB raw and 80.84 kB gzip (260.75 kB and 80.79 kB at step 8), worker chunk 7.34 kB raw and 2.95 kB gzip unchanged, CSS 19.68 kB raw and 5.00 kB gzip (19.65 kB and 4.99 kB at step 8), HTML 1.97 kB raw and 0.69 kB gzip (1.07 kB and 0.48 kB at step 8), plus manifest, service worker and icons listed above. `pnpm audit` reports no known vulnerabilities after the override. Lighthouse 13.9.1 against `pnpm preview` with `/usr/bin/google-chrome` scored 100 performance, 100 accessibility and 100 best practices on both mobile (FCP 0.9 s, LCP 1.7 s, TBT 0 ms, CLS 0) and desktop (FCP 0.2 s, LCP 0.4 s, TBT 0 ms, CLS 0); manifest, icons, metadata, strict CSP, service worker control and offline reload/play are also covered by `tests/e2e/pwa.spec.ts` and `tests/e2e/security.spec.ts`.

The UI overhaul (icon-only controls, settings disclosure panel, difficulty chooser and confirmation dialog) evaluated the areas above before writing code and adopted `lucide-react` 1.94.0:

| Area                                    | Decision                    | Reason                                                                                                                                                                                                                                                                        |
| --------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Icons                                   | Adopt `lucide-react` 1.94.0 | ISC license, tree-shakable inline SVG components for `Undo2`, `Redo2`, `Eraser`, `PencilLine`, `Pause`, `Play`, `Settings`, `ChevronDown` and `Check`, React 19 peer satisfied, and it replaces the hand-written SVG map in `src/ui/icons.tsx`. Imports stay inside `src/ui`. |
| Class composition                       | Defer `cn`                  | New components use static class strings and the existing `ControlButton` base; no conditional Tailwind conflict needs resolving yet.                                                                                                                                          |
| Headless components                     | Defer Base UI               | The settings panel and difficulty chooser use native controls with a local disclosure hook, and the confirmation uses native `<dialog>` with `role="alertdialog"`; no complex widget justifies a behavior library.                                                            |
| Generic hooks                           | Defer `usehooks-ts`         | The disclosure hook is app-specific pointer, Escape and focus handling covered by tests; no generic helper would replace it.                                                                                                                                                  |
| Keyboard shortcuts                      | Keep `react-hotkeys-hook`   | Shortcut behavior is unchanged; global shortcuts now scope off while a disclosure panel or confirmation dialog is open.                                                                                                                                                       |
| Animation, state, forms, i18n and dates | Keep current code           | Panel and tooltip visibility use existing CSS with forced-colors and reduced-motion coverage; strings stay in `src/i18n` dictionaries.                                                                                                                                        |

Dependency evidence for `lucide-react` 1.94.0: ISC license with the package `LICENSE`, no runtime dependencies, React peer `^16.5.1 || ^17.0.0 || ^18.0.0 || ^19.0.0`, ESM entry at `dist/esm/lucide-react.mjs`, `sideEffects: false`, and imports confined to `src/ui/ActionBar.tsx`, `src/ui/TopBar.tsx`, `src/ui/DifficultyMenu.tsx` and `src/ui/SettingsMenu.tsx`. The distributed ESM entry contains no `fetch`, `XMLHttpRequest`, `WebSocket`, `eval` or `new Function` use, so it needs no network, telemetry or inline script and works under the strict CSP. Plain `pnpm audit` reports no known vulnerabilities. Production build from `pnpm build` against baseline commit `8d96243` without the overhaul: JavaScript 269.42 kB raw and 84.00 kB gzip (260.91 kB and 80.84 kB before, delta +8.51 kB raw and +3.16 kB gzip), worker chunk 7.34 kB raw unchanged, CSS 23.19 kB raw and 5.78 kB gzip (19.68 kB and 5.00 kB before, delta +3.51 kB raw and +0.78 kB gzip), HTML 1.97 kB raw and 0.69 kB gzip (1.97 kB and 0.69 kB before), manifest 0.49 kB unchanged, precache 296.33 KiB (284.59 KiB before, delta +11.74 KiB). The delta covers the library imports, borderless controls and layout rules, disclosure panels, confirmation dialog, tooltip and switch styles, not the library alone.

## Headless component libraries

These libraries supply behavior and accessibility without visual styles. They are the right layer to evaluate first because the app already owns its Tailwind tokens and visual design.

| Package                 | Version | License    | Weekly downloads | Latest npm publish | GitHub stars | Last push  |
| ----------------------- | ------- | ---------- | ---------------- | ------------------ | ------------ | ---------- |
| `@base-ui/react`        | 1.10.0  | MIT        | 35,996,683       | 2026-12-18         | 11,686       | 2026-12-19 |
| `radix-ui`              | 1.9.1   | MIT        | 31,385,616       | 2026-12-17         | 19,841       | 2026-12-17 |
| `react-aria-components` | 1.23.0  | Apache-2.0 | 9,019,357        | 2026-12-02         | 16,150       | 2026-12-19 |
| `@headlessui/react`     | 2.2.10  | MIT        | 10,337,791       | 2026-04-07         | 28,864       | 2026-04-13 |
| `@ark-ui/react`         | 5.40.3  | MIT        | 1,680,986        | 2026-12-10         | 5,522        | 2026-12-19 |

### `@base-ui/react`

- Official description: unstyled React component library focused on accessibility, performance and developer experience, from the creators of Radix, Material UI and Floating UI.
- Documentation says it supports WAI-ARIA patterns, React 17 and newer, Vite and Tailwind without prescribing a styling solution.
- Official page: `https://base-ui.com/react/overview/about`.
- Repository: `https://github.com/mui/base-ui`.
- React peer range: `^17 || ^18 || ^19`.
- Fit: strongest default if the app needs a menu, popover, tooltip, combobox, switch or non-native dialog later. Base UI does not bundle CSS, so Tailwind v4 tokens stay in control.
- Note: the package has runtime dependencies on Floating UI utilities, `use-sync-external-store` and `@babel/runtime`. Optional peers include `date-fns` and `@date-fns/tz` for date components we would not use.

### `radix-ui`

- Official description: low-level, unstyled, accessible primitives that can be adopted incrementally. The unified package is recommended by the docs and is tree-shakeable.
- Documentation covers WAI-ARIA patterns, focus management and keyboard navigation.
- Official page: `https://www.radix-ui.com/primitives/docs/overview/introduction`.
- Repository: `https://github.com/radix-ui/primitives`.
- React peer range: `^16.8 || ^17.0 || ^18.0 || ^19.0 || ^19.0.0-rc`.
- Fit: the most established option with the largest Radix community and documentation corpus. It remains actively released. It is a good conservative choice if the project prefers the longest track record over Base UI's newer API.
- Note: the unified package depends on many individual `@radix-ui/react-*` packages; Vite tree-shaking should keep unused primitives out of the bundle, but bundle size should be checked after adoption.

### `react-aria-components`

- Official description: over 50 styleable components built on React Aria with built-in behavior, accessibility and internationalization, tested across devices and screen readers.
- Official page: `https://react-aria.adobe.com/`.
- Repository: `https://github.com/adobe/react-spectrum`.
- React peer range: `^16.8.0 || ^17.0.0-rc.1 || ^18.0.0 || ^19.0.0-rc.1`.
- Fit: best choice if screen-reader correctness and keyboard interaction depth are the primary concern, for example complex overlays, menus, tables or date fields. It also offers a low-level hook API when the high-level component structure does not fit.
- Trade-off: it pulls `react-aria`, `react-stately`, `@internationalized/date` and related packages, and its built-in internationalization overlaps with the project's own typed locale dictionaries. It is more machinery than the current board and settings dialog require.

### `@headlessui/react`

- Official description: unstyled, accessible components designed to integrate with Tailwind CSS.
- Official page: `https://headlessui.com/`.
- Repository: `https://github.com/tailwindlabs/headlessui`.
- React peer range: `^18 || ^19 || ^19.0.0-rc`.
- Fit: familiar to Tailwind users and smaller in surface area than Base UI or Radix. The component catalog is focused on dialog, menu, listbox, combobox, tabs, radio group and similar patterns.
- Trade-off: latest npm publish is April 2026, older than the other options in this table, and the package depends on React Aria focus/interaction packages, Floating UI and `@tanstack/react-virtual`. There is no strong reason to prefer it for this app.

### `@ark-ui/react`

- Official description: headless library with 45+ accessible components, framework-agnostic API and state machines from Zag.js.
- Official page: `https://ark-ui.com/`.
- Repository: `https://github.com/chakra-ui/ark`.
- React peer range: `>=18.0.0`.
- Fit: useful if the same component API will be shared across React, Vue, Solid or Svelte, or if explicit state machines are wanted for complex widgets.
- Trade-off: smaller React adoption than Base UI, Radix or Headless UI and a large dependency graph of `@zag-js/*` packages. Cross-framework reuse is not a current requirement.

### `shadcn/ui`

`shadcn/ui` is a component registry and CLI workflow, not a single runtime component package. Its changelog reports that components are available for Base UI, React Aria and Radix across eight styles, and that in September 2026 the shared `cn` helper moved into the separate `cn` package. For this app, copying generated components would add files and dependencies before there is a real need. It is more useful as a source of patterns and as validation that Base UI, Radix and React Aria are all first-class modern foundations. If shadcn/ui is adopted later, pick one foundation and do not mix all three.

## Icon libraries

The app currently has seven hand-written inline SVG icons in `src/ui/icons.tsx`: undo, redo, erase, notes, pause, play and menu. They use a 24px viewBox, round caps, currentColor and a 1.8 stroke width. A library becomes worthwhile when the icon set grows or the button icons are next touched; the seven hand-written icons remain until then. Any icon package must still render inline SVG to respect the offline and strict CSP requirements.

| Package                 | Version | License | Weekly downloads | Latest npm publish | GitHub stars | Last push  |
| ----------------------- | ------- | ------- | ---------------- | ------------------ | ------------ | ---------- |
| `lucide-react`          | 1.94.0  | ISC     | 151,900,483      | 2026-12-17         | 26,616       | 2026-12-17 |
| `react-icons`           | 5.7.0   | MIT     | 12,800,537       | 2026-06-30         | 12,699       | 2026-12-11 |
| `@phosphor-icons/react` | 2.1.10  | MIT     | 9,143,348        | 2025-05-22         | 1,821        | 2026-01-06 |
| `@heroicons/react`      | 2.2.0   | MIT     | 6,539,211        | 2024-11-18         | 23,966       | 2026-05-12 |
| `@tabler/icons-react`   | 3.60.0  | MIT     | 5,957,661        | 2026-12-18         | 23,073       | 2026-12-19 |
| `@iconify/react`        | 6.0.5   | MIT     | 1,661,951        | 2026-12-05         | 6,452        | 2026-12-19 |

### `lucide-react`

- Official docs: each icon is a standalone React component that renders an optimized inline SVG; the library is tree-shakable, typed for TypeScript, and supports size, color and stroke width props (`https://lucide.dev/guide/packages/lucide-react`).
- Repository: `https://github.com/lucide-icons/lucide`.
- React peer range: `^16.5.1 || ^17.0.0 || ^18.0.0 || ^19.0.0`.
- Package metadata: no dependencies, `sideEffects: false`, exports both the main entry and per-icon paths.
- Fit: best match for the current design. The icons are inline SVG on a 24px grid with a consistent stroke, so the existing button layout and Tailwind classes stay unchanged. Pass `strokeWidth={1.8}` to preserve the current visual weight if desired.
- Constraint check: CSP allows inline SVG, and no network request is made. Keep `aria-hidden="true"` and `focusable="false"` on decorative icons so the button's translated text remains the accessible name.
- Spec check: the Stack section defers icon dependencies to `docs/PRINCIPLES.md#dependency-policy`, so adopting it changes only the dependency record and lockfile; no spec line needs to change.

### Other icon options

- `@tabler/icons-react`: large catalog, very active (published 2026-12-18), MIT, React 16+. Good alternative if Lucide does not cover a required glyph later. It depends on `@tabler/icons` at the same version, so it is a slightly larger install footprint.
- `@phosphor-icons/react`: popular, MIT, but latest npm publish is May 2025 and the repository last moved in January 2026. That is less active than Lucide and Tabler.
- `@heroicons/react`: Tailwind Labs family with outline, solid and mini sets, MIT. Latest npm publish is November 2024 and repository last push is May 2026. A reasonable small-set option, but its set is more limited and less current than Lucide.
- `react-icons`: aggregator across many icon families, MIT, high install count. Importing from a single family can tree-shake, but mixing families produces inconsistent visual weights and the package exposes a much larger surface than this app needs.
- `@iconify/react`: meta-catalog spanning many sets, MIT, active. It is designed for broad icon catalog access and adds an extra type dependency. For seven to fifteen icons, a direct component package is simpler and easier to audit offline.

## Generic hook libraries

| Package              | Version | License   | Weekly downloads | Latest npm publish | GitHub stars | Last push  |
| -------------------- | ------- | --------- | ---------------- | ------------------ | ------------ | ---------- |
| `usehooks-ts`        | 3.1.1   | MIT       | 9,731,835        | 2025-02-05         | 7,853        | 2026-12-18 |
| `react-use`          | 17.6.1  | Unlicense | 5,177,323        | 2026-06-10         | 43,966       | 2026-06-10 |
| `@uidotdev/usehooks` | 2.4.1   | MIT       | 1,779,595        | 2023-10-23         | 11,491       | 2025-05-24 |
| `ahooks`             | 3.11.0  | MIT       | 1,387,758        | 2026-10-27         | 14,982       | 2026-11-22 |

### `usehooks-ts`

- Official docs describe it as a TypeScript hook library that is lightweight and tree-shakable (`https://usehooks-ts.com/`). Individual hooks are documented with typed APIs and source.
- Repository: `https://github.com/juliencrn/usehooks-ts`.
- React peer range: `^16.8.0 || ^17 || ^18 || ^19 || ^19.0.0-rc`.
- Fit: good source for generic browser hooks such as `useDebounceCallback` (debounced callback with `cancel`, `flush` and `isPending`) and `useMediaQuery` (Match Media listener). Both are documented at `https://usehooks-ts.com/react-hook/use-debounce-callback` and `https://usehooks-ts.com/react-hook/use-media-query`.
- Integration rule: do not use `useLocalStorage` for settings or saved games. Its docs show that it reads and writes `window.localStorage` directly, which would bypass the validated storage boundary in `src/storage` and the serializers in `src/game`. Use a small local hook that calls the storage adapters, or use `useDebounceCallback` only around those adapter calls.
- Caveats: the homepage says it has no dependencies, but npm metadata for 3.1.1 lists `lodash.debounce` as a runtime dependency. Its latest npm release is February 2025 even though the repository receives commits. Both facts are acceptable for a small utility set, but they are reasons to import only hooks that are actually needed.

### Other hook options

- `@uidotdev/usehooks`: MIT, zero dependencies, React 18+. Latest npm publish is October 2023 and repository last push is May 2025, so maintenance looks weaker than `usehooks-ts`.
- `ahooks`: broad Alibaba-maintained hook set, MIT, active, React 19 compatible. Its runtime dependencies include `lodash`, `dayjs`, `js-cookie`, `screenfull` and polyfills. That is a large footprint for a small offline game.
- `react-use`: very popular historically, but broad and legacy-oriented, with many runtime dependencies including `nano-css`, `screenfull` and `js-cookie`. Not a good fit for a minimal strict TypeScript app.

## Keyboard shortcuts

The spec requires digits, arrow navigation, Backspace or Delete, `N`, `Ctrl/Cmd+Z`, `Shift+Ctrl/Cmd+Z`, `P`, `?` and `Escape`. Grid navigation with roving tabindex and cell-level key handling belongs in the board component. Global shortcuts could use a small hook library or a single hand-written keydown handler.

| Package              | Version | License | Weekly downloads | Latest npm publish | GitHub stars | Last push  |
| -------------------- | ------- | ------- | ---------------- | ------------------ | ------------ | ---------- |
| `react-hotkeys-hook` | 5.4.0   | MIT     | 7,638,274        | 2026-11-09         | 3,502        | 2026-12-15 |
| `tinykeys`           | 4.0.1   | MIT     | 434,572          | 2026-09-25         | 4,109        | 2026-09-25 |

- `react-hotkeys-hook`: MIT, zero dependencies, React peer `>=16.8.0`, active. Official docs show a `useHotkeys` hook API (`https://react-hotkeys-hook.vercel.app/docs/intro`). Repository is `https://github.com/JohannesKlauss/react-keymap-hook`.
- `tinykeys`: MIT, zero dependencies, described by npm as a tiny (~1 KB) modern keybinding library. It is framework-agnostic, so a React integration needs a small effect wrapper. Repository: `https://github.com/jamiebuilds/tinykeys`.
- Integration check: step 6 adopted `react-hotkeys-hook` 5.4.0 in `src/ui/use-game-shortcuts.ts`. Component tests cover the platform `mod` modifier path, form-field targets and paused state behavior; `tests/e2e/interactions.spec.ts` covers the browser flow.

## Class composition and variants

The UI currently joins conditional Tailwind classes manually in `Board`, `ControlButton` and other components. A merge helper removes ambiguity when caller classes override base classes.

| Package                    | Version | License    | Weekly downloads | Latest npm publish | GitHub stars | Last push  |
| -------------------------- | ------- | ---------- | ---------------- | ------------------ | ------------ | ---------- |
| `cn`                       | 0.5.2   | MIT        | 29,959,043       | 2026-11-02         | 1,836        | 2026-11-02 |
| `clsx`                     | 2.1.1   | MIT        | 189,860,916      | 2024-04-23         | 9,853        | 2026-12-03 |
| `tailwind-merge`           | 3.7.3   | MIT        | 126,241,978      | 2026-12-01         | 5,707        | 2026-12-18 |
| `class-variance-authority` | 0.7.1   | Apache-2.0 | 93,109,979       | 2024-11-26         | 6,931        | 2026-12-16 |

- `cn`: shadcn's drop-in replacement for `clsx` plus `tailwind-merge`, zero dependencies, framework-agnostic, supports Tailwind CSS v4, and exports `cn`, `twMerge`, `twJoin` and `clsx` (`https://github.com/shadcn-ui/cn`). It was introduced in September 2026 and is already used by shadcn/ui, so adoption is high, but its major version is still 0.x.
- `clsx` and `tailwind-merge`: the mature two-package combination. `clsx` handles conditional strings; `tailwind-merge` resolves conflicting Tailwind utilities and documents support for Tailwind v4.0 through v4.3 (`https://github.com/dcastil/tailwind-merge`). This is the safest choice if package age matters more than consolidating two imports into one.
- `class-variance-authority`: type-safe variant definitions for Tailwind or other CSS systems, documented at `https://cva.style/docs`. It is useful once a component has multiple visual variants. The current UI has only a few buttons and panels, so adding CVA now would be speculative. Revisit if button or dialog variants multiply.

## Libraries not recommended for this MVP

- **State management (`zustand`, `jotai`)**: both are well maintained and popular, but the game state is a pure reducer with explicit serialization, undo and redo. Adding a store would duplicate state ownership and weaken the layer boundaries. Keep the reducer.
- **Animation (`motion`)**: `motion` 15.0.3 is MIT, active and powerful (42,319,401 weekly downloads, published 2026-12-15), but the spec limits motion to 120 to 200 ms state feedback that CSS transitions and keyframes already cover, including `prefers-reduced-motion`. Adding an animation runtime is not justified without a concrete motion requirement.
- **Forms and validation**: the settings dialog uses native radios and checkboxes, and the save and URL parsers are small typed boundary functions with zod-free tests. A form library or schema library would add abstraction without replacing meaningful code.
- **Internationalization runtime**: the project has typed English and Portuguese dictionaries, a key parity test and `Intl` formatting. A runtime such as `react-i18next` or `react-intl` would duplicate that system and complicate the strict key and placeholder parity checks.
- **Date libraries**: all displayed values come from `Intl` and elapsed milliseconds. No date arithmetic library is needed.
- **Styled component kits (MUI, Mantine, Chakra UI, HeroUI and similar)**: they bring their own token systems, CSS-in-JS or style layers, and heavier bundles. The project already owns a small OKLCH token system and Tailwind v4 layout. Headless primitives fit better if behavior libraries become necessary.
- **Router**: the app has one screen and no URL routes beyond optional seed and difficulty parameters. No router is needed.

## Integration notes for this repo

Adoption checks, evidence requirements and layer rules live in `docs/PRINCIPLES.md#dependency-policy` and `docs/specs/0001-mvp.md#architecture`. The notes below are specific to the recommended packages.

1. When the next UI change touches the button icons, adopt `lucide-react` and replace the hand-written paths in `src/ui/icons.tsx` with direct icon imports while keeping the button accessible names and `aria-hidden` behavior.
2. Add one class composition helper in `src/ui` and use it in existing components when a class merge case actually appears. Do not refactor every file just to introduce it.
3. Leave the settings dialog on native `<dialog>` and native inputs. If a later feature needs a complex overlay or menu, adopt Base UI as the single headless foundation rather than mixing several primitive libraries.
4. `react-hotkeys-hook` was adopted in step 6 for global shortcuts in `src/ui/use-game-shortcuts.ts`; grid navigation and cell key handling stay in `src/ui/Board.tsx`. `usehooks-ts` remains deferred until a concrete hook need appears in step 7.

## Sources

- npm registry and downloads API: `https://registry.npmjs.org/`, `https://api.npmjs.org/downloads/`
- GitHub REST API: `https://api.github.com/`
- Base UI: `https://base-ui.com/react/overview/about`, `https://github.com/mui/base-ui`
- Radix Primitives: `https://www.radix-ui.com/primitives/docs/overview/introduction`, `https://github.com/radix-ui/primitives`
- React Aria: `https://react-aria.adobe.com/`, `https://github.com/adobe/react-spectrum`
- Headless UI: `https://headlessui.com/`, `https://github.com/tailwindlabs/headlessui`
- Ark UI: `https://ark-ui.com/`, `https://github.com/chakra-ui/ark`
- shadcn/ui changelog: `https://ui.shadcn.com/docs/changelog`
- Lucide React: `https://lucide.dev/guide/packages/lucide-react`, `https://github.com/lucide-icons/lucide`
- Tabler Icons: `https://github.com/tabler/tabler-icons`
- Phosphor React: `https://github.com/phosphor-icons/react`
- Heroicons: `https://github.com/tailwindlabs/heroicons`
- React Icons: `https://github.com/react-icons/react-icons`
- Iconify: `https://github.com/iconify/iconify`
- usehooks-ts: `https://usehooks-ts.com/`, `https://github.com/juliencrn/usehooks-ts`
- react-hotkeys-hook: `https://react-hotkeys-hook.vercel.app/docs/intro`, `https://github.com/JohannesKlauss/react-keymap-hook`
- tinykeys: `https://github.com/jamiebuilds/tinykeys`
- tailwind-merge: `https://github.com/dcastil/tailwind-merge`
- cn: `https://github.com/shadcn-ui/cn`
- Class Variance Authority: `https://cva.style/docs`
- Motion: `https://github.com/motiondivision/motion`
