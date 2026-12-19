# Sudoku

Unlimited Sudoku puzzles in the browser, with a minimalist interface, light and dark themes, English and Brazilian Portuguese, and offline support. Built as a static site with no backend.

## Development

Requires Node 22 and pnpm 11.

```sh
pnpm install
pnpm dev
```

## Checks

`pnpm verify` runs the format check, typecheck, unit tests and production build.

```sh
pnpm verify
pnpm test:e2e
pnpm audit
```

## Security and privacy

- No backend, accounts, analytics or third-party requests. Game state and settings stay in `localStorage`.
- Production builds include a strict Content-Security-Policy meta tag and `referrer` policy, with no inline scripts or inline styles.
- Saves, settings and URL parameters are validated before use; invalid input is ignored.
- GitHub Pages cannot set custom response headers, so framing protection (`frame-ancestors`) and MIME-sniffing headers are a hosting limitation, not a claim of the meta policy.

## Design and plan

- `docs/specs/0001-mvp.md`: scope, architecture, engineering standards, accessibility, security and
  steps.
- `docs/PRINCIPLES.md`: working principles, dependency policy and the mandatory review protocol.
- `docs/DESIGN.md`: visual design decisions and board states.
- `docs/research/react-libraries.md`: evaluated React libraries, package metrics and integration
  notes.
- `AGENTS.md`: project working agreement and review gate.
