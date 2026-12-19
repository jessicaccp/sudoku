## Summary

<!-- What changed and why. Link the spec step or issue when applicable. -->

## Verification

- [ ] `pnpm format` run when files changed
- [ ] `pnpm verify` passed
- [ ] `pnpm test:e2e` passed for UI, built-site, security or PWA changes
- [ ] Browser checked at 320px, 768px and 1280px, at 200% zoom, in both themes and both languages when UI changed
- [ ] `pnpm audit` passed when dependencies changed
- [ ] Production build size compared when a runtime dependency was added or upgraded

## Review against the principles

- [ ] Specification fit and verification gates reviewed against `docs/specs/0001-mvp.md` and `docs/PRINCIPLES.md`
- [ ] Principles and standards reviewed against `docs/PRINCIPLES.md` and `docs/DESIGN.md`
- [ ] Layer boundaries respected; no UI, React or browser APIs in lower layers; no direct storage calls outside `src/storage`
- [ ] State changes go through the reducer; visible text and formatted values go through `src/i18n` and `Intl`
- [ ] Dependency policy followed; evaluation recorded in `docs/research/` when a dependency changed; spec updated when a rule changed
- [ ] New behavior tested at its lowest owning layer; bug fix includes a regression test; no weakened assertions
- [ ] Diff checked for stray files, debug code, dead code, credentials, raw data and unrequested reformatting
- [ ] Accessibility, theme, i18n and security impact considered

## Accepted follow-ups

<!-- Non-blocking findings intentionally left for later, with reasons. -->
