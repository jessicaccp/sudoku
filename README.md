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
- `pnpm test:e2e`: Playwright tests against the production build; install Chromium first with `pnpm exec playwright install chromium`.
- `pnpm audit`: dependency security audit.

Script definitions live in `package.json`; `pnpm audit` is built into pnpm.

## Continuous integration and deployment

Pushes and pull requests run `.github/workflows/ci.yml`: format and lint checks, typecheck, unit tests, production build, dependency audit and Playwright e2e. Pushes to `main` deploy the production build to GitHub Pages at `https://jessicaccp.github.io/sudoku/` after the checks job succeeds, using the `github-pages` environment.

The site is static with relative asset URLs and works from a domain root or a subpath. To reproduce the production build locally, run `pnpm build` and serve `dist/` with `pnpm preview`. GitHub Pages must be configured once with `Settings` → `Pages` → `Source` set to `GitHub Actions`; the workflow uses the `github-pages` environment and the `pages: write` and `id-token: write` permissions.

## Security and privacy

Product constraints, Content-Security-Policy, trust boundaries and hosting limitations are specified in `docs/specs/0001-mvp.md#security-and-privacy`.

## Documentation

- `docs/PRINCIPLES.md`: entry point, document ownership map, dependency policy, verification and review protocol.
- `docs/specs/0001-mvp.md`: product scope, architecture, engineering standards, UI and accessibility requirements, delivery steps.
- `docs/DESIGN.md`: visual implementation choices and board states.
- `docs/research/react-libraries.md`: library evaluation and recommendations.
- `AGENTS.md`: entry index for coding sessions.
