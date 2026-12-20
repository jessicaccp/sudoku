# Principles and review protocol

This document is the entry point for project rules and the map of owning documents. It owns the process rules that do not belong to a product or design document: repository rules, dependency policy, verification and testing gates, the mandatory review protocol and commit hygiene.

## Single source of truth for documents

Each rule has one owning document. Other documents link to the owner instead of restating the rule. When a decision changes a rule, update the owner in the same change and fix links; do not copy the rule elsewhere.

| Document                           | Owns                                                                                                                                                                                                                                                     |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/specs/0001-mvp.md`           | Product goal, assumptions, stack, architecture and layer boundaries, engineering and code standards, product behavior (puzzle, game, i18n, theme, persistence, security), UI and accessibility requirements, delivery steps and step acceptance criteria |
| `docs/DESIGN.md`                   | Exact visual implementation choices: layout values, tokens, board state cues, motion and focus styling                                                                                                                                                   |
| `docs/research/react-libraries.md` | Library evaluation evidence and current recommendations                                                                                                                                                                                                  |
| `docs/PRINCIPLES.md`               | Repository rules, dependency policy, verification and testing gate, mandatory review protocol, commit hygiene                                                                                                                                            |
| `README.md`                        | Local setup and command reference                                                                                                                                                                                                                        |
| `AGENTS.md`                        | Entry index; contains no rules                                                                                                                                                                                                                           |

## Repository rules

- Base every action or decision on a documented standard, a project requirement, an explicit user decision or demonstrated benefit. When no basis exists, surface the gap and confirm before creating files, rules, dependencies or abstractions.
- Write all repository content in English: code, comments, docs, tests and commits.
- Do not expose tooling or process in the repository. Do not use a real person's name in examples.
- Never commit credentials, `.env` files, raw data or generated artifacts. Check `git status` before committing.
- Prefer commas and periods in prose. Avoid em dashes in authored text.
- In Markdown, keep each paragraph on one physical line. Break lines only for an intentional paragraph break or structural boundary (heading, list item, table row, code fence).

Code rules (layering, naming, types, comments, trust boundaries, DRY) live in `docs/specs/0001-mvp.md#engineering-standards`. Product rules live in `docs/specs/0001-mvp.md`. Visual implementation choices live in `docs/DESIGN.md`.

## Dependency policy

Prefer a maintained, well-adopted library over hand-written code when it replaces real complexity and fits the project constraints. Do not add a dependency for a small problem the platform already solves, and do not install a library before the feature that needs it exists.

At the start of each delivery step, check the current recommendations in `docs/research/react-libraries.md#recommendations-at-a-glance` and record in that note whether each relevant candidate is adopted, deferred or declined, with the reason.

Before adding or upgrading a runtime dependency:

1. Check official documentation, package registry metadata and repository activity, including React 19 compatibility, TypeScript types, ESM and tree-shaking support.
2. Confirm it works offline and under the strict CSP in `docs/specs/0001-mvp.md#security-and-privacy`, with no runtime network request, telemetry or inline script requirement.
3. Confirm a permissive license (MIT, ISC or Apache-2.0), no known security issue and a clean `pnpm audit`.
4. Keep the import inside `src/ui` unless a lower-layer exception is documented and the spec architecture is updated.
5. Prefer native platform features first: native `<dialog>`, native inputs, `Intl` and `prefers-*` media queries. Choose one headless foundation and do not mix several.
6. Record the evaluation and decision in `docs/research/react-libraries.md`, compare the production build size, run the verification gate below and update the spec when the dependency changes a stated rule.

Current candidates and recommendations live in `docs/research/react-libraries.md#recommendations-at-a-glance`; packages not recommended live in `docs/research/react-libraries.md#libraries-not-recommended-for-this-mvp`.

## Testing and verification

This section is the single source for verification steps. Every code change ends with:

1. `pnpm format` when files changed, then `pnpm verify`.
2. `pnpm test:e2e` for UI changes and any change that affects the built site, security or PWA.
3. A browser check for UI changes at 320px, 768px and 1280px widths, at 200% zoom, on short windows, in both themes and both languages, plus screenshots where visual decisions changed.
4. `pnpm audit` after adding or upgrading dependencies.
5. A final `git status` and diff check for stray files, debug code, credentials or accidental reformatting.

Command definitions live in `README.md#checks`.

Testing rules:

- New non-trivial logic starts with a failing test that fails for the right reason (red), then the implementation makes it pass (green).
- A bug fix includes a regression test that fails before the fix.
- New behavior is tested at the lowest layer that owns it. Pure domain, game and i18n logic is tested in Node; UI behavior is tested with Testing Library; user flows are tested with Playwright.
- Do not weaken an existing assertion to make a test pass. When behavior changes, update the behavior test in the same change.
- Domain property tests cover the invariants listed in step 2 of the spec.
- Automated accessibility checks and the manual pass follow `docs/specs/0001-mvp.md#accessibility`.

## Mandatory review protocol

Every non-trivial change gets a review before it is committed or reported, not only at the end of a milestone. A change is reviewed on these axes:

1. **Spec axis**: does the change implement the requested behavior and acceptance criteria? Is anything missing, overbuilt or out of scope? Does it follow the current step in `docs/specs/0001-mvp.md`?
2. **Principles and standards axis**: does the change follow the engineering standards in `docs/specs/0001-mvp.md#engineering-standards`, the visual decisions in `docs/DESIGN.md` and the rules in this document? Does it avoid duplicated rules and speculative abstractions?
3. **Dependency axis**: if a dependency was added or changed, is the evidence recorded in `docs/research/react-libraries.md`, does it meet the dependency policy, is the license compatible, is the bundle impact checked and is the spec updated?
4. **Verification axis**: are the required commands green, are browser checks done for UI changes and are new tests present without weakened assertions?
5. **Diff axis**: are there stray files, debug logs, credentials, raw data, unrequested reformatting, dead code or committed artifacts?

Review outcomes:

- Fix blocking findings before committing. Do not proceed with known correctness, security, accessibility, data-loss or rule violations.
- Record accepted non-blocking findings as tracked follow-ups in the project notes or an issue, with the reason they are accepted. Never hide them.
- Present the review summary and verification evidence when reporting the change. Include the commands run and any browser checks performed.
- This protocol is a project convention. `.github/workflows/ci.yml` runs the automated verification commands on pushes and pull requests, and deploys to GitHub Pages after the checks job passes on `main`. Local gates and the review reported with each change remain part of the process, including for changes written in a hurry or late in a milestone.

## Commit hygiene

- Use Conventional Commits in English with one line: `feat:`, `fix(scope):`, `refactor:`, `docs:`, `test:` or `chore:`. No multi-paragraph body.
- One responsibility per commit. Do not mix unrelated refactors, formatting and behavior changes.
- When work in this repository is finished, commit by responsibility and push to the remote without waiting for a separate order. A reading, review or discussion task produces no commit.
