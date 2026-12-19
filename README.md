# Sudoku

Unlimited Sudoku puzzles in the browser, with a minimalist interface, light and dark themes, English and Brazilian Portuguese, and offline support. Built as a static site with no backend.

## Development

Requires Node 22 and pnpm 11.

```sh
pnpm install
pnpm dev
```

## Checks

- `pnpm format`: format files and apply safe lint fixes with Biome.
- `pnpm verify`: Biome check, typecheck, unit tests and production build.
- `pnpm test:e2e`: Playwright tests against the production build.
- `pnpm audit`: dependency security audit.

Script definitions live in `package.json`; `pnpm audit` is built into pnpm.

## Security and privacy

Product constraints, Content-Security-Policy, trust boundaries and hosting limitations are
specified in `docs/specs/0001-mvp.md#security-and-privacy`.

## Documentation

- `docs/PRINCIPLES.md`: entry point, document ownership map, dependency policy, verification and
  review protocol.
- `docs/specs/0001-mvp.md`: product scope, architecture, engineering standards, UI and
  accessibility requirements, delivery steps.
- `docs/DESIGN.md`: visual implementation choices and board states.
- `docs/research/react-libraries.md`: library evaluation and recommendations.
- `AGENTS.md`: entry index for coding sessions.
