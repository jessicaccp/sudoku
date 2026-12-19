# Project working agreement

Static browser Sudoku PWA built with React 19, Vite, strict TypeScript, Tailwind CSS v4 and
pnpm. Content in this repository is written in English.

## Before changing anything

Read the relevant documents first:

- `docs/PRINCIPLES.md`: working principles, dependency policy and mandatory review protocol.
- `docs/specs/0001-mvp.md`: scope, architecture, engineering standards, accessibility and
  delivery steps.
- `docs/DESIGN.md`: visual design decisions for UI work.
- `docs/research/react-libraries.md`: dependency evaluation and integration notes.

## Structure and boundaries

- `src/domain`: pure Sudoku rules, solver, generator and rater.
- `src/game`: pure reducer, history, timer, win condition and serialization.
- `src/i18n`: dictionaries, locale resolution, translation and formatting.
- `src/storage`: localStorage and URL adapters and trust-boundary parsing.
- `src/worker`: puzzle generation protocol.
- `src/ui`: React components, hooks, providers and styling.
- `tests/e2e`: Playwright flows and accessibility checks.
- `tests/fixtures`: shared test grids.
- `docs`: spec, design, principles and research notes.

Dependencies point inward. Lower layers never import React, the DOM, browser APIs or `src/ui`.
State changes go through the game reducer. Persistence belongs to `src/storage`, never direct
`localStorage` calls from components. Visible text, labels and formatted values belong to
`src/i18n` and `Intl`. Biome overrides in `biome.json` enforce layer boundaries and restricted
globals; do not weaken them.

## Commands

- `pnpm dev`: start the Vite development server.
- `pnpm format`: format and apply safe lint fixes with Biome.
- `pnpm verify`: Biome check, typecheck, Vitest unit tests and production build.
- `pnpm test:e2e`: Playwright tests against the production build.
- `pnpm audit`: dependency security audit.

## Dependencies

Prefer proven, maintained libraries over hand-written code when they fit the static, offline,
strict-CSP constraints. Follow the dependency policy in `docs/PRINCIPLES.md` and record
evaluation evidence in `docs/research/`. Do not install a package before the feature exists.
Update `docs/specs/0001-mvp.md` when a dependency changes a stated rule. Keep UI libraries in
`src/ui`.

## Verification and review gate

Follow the verification gates and mandatory review protocol in `docs/PRINCIPLES.md`. Every
non-trivial change is reviewed before commit or report on both axes: specification fit and
compliance with `docs/PRINCIPLES.md`, `docs/specs/0001-mvp.md` and `docs/DESIGN.md`. Fix
blocking findings before committing; report accepted follow-ups explicitly. Complete
`.github/pull_request_template.md` for pull requests.

Do not weaken tests or existing assertions to make a change pass. Add a regression test for
bug fixes and tests at the lowest owning layer for new behavior. Write comments only for the
why, use full names, avoid speculative abstractions and never commit credentials, `.env`
files, raw data or generated artifacts.

## Commits

Use one-line Conventional Commits in English (`feat:`, `fix(scope):`, `refactor:`, `docs:`,
`test:`, `chore:`), one responsibility per commit. Do not mix unrelated formatting or
refactors with behavior changes. Reading, review or discussion tasks produce no commit.
