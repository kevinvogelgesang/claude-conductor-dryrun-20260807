# Spec: toy — `subtract(a, b)` utility

**Date:** 2026-08-07
**Board item:** `toy: subtract util` (item 1 of 2, `conductor-dryrun-b-clone` roadmap)
**Branch:** `feat/toy-subtract-util`
**Base SHA:** `96dce34de09551d02e021e9e86c2c3691f5d43ab`

## Purpose

Add a `subtract(a, b)` arithmetic utility with a passing unit test.

The feature is deliberately trivial. Its real job is to be a *thin but genuine* change
that exercises the whole claude-conductor pipeline — spec → spec-review → plan →
plan-review → implement → gates → branch-review → PR — against a real pull request on
the protected `main` branch. Two things follow from that, and they shape every decision
below:

1. **The change must be real enough to be reviewable.** A no-op or a test-only commit
   would not exercise the gates meaningfully.
2. **The change must be small enough that nothing in it can plausibly fail for reasons
   unrelated to the pipeline.** Any complexity we add is complexity that can produce a
   red gate that tells us nothing about the conductor.

Item 2 on the same roadmap (`toy: divide util`) depends on this item merging and will
add `divide(a, b)`. The file layout chosen here is therefore a small API decision, not
just a placement decision — item 2 inherits it.

## Current state

The repository is a bare scaffold at `96dce34`:

```
package.json                    # name conductor-dryrun-b, private, scripts.test = "node --test"
test/placeholder.test.js        # CommonJS; require('node:test') + require('node:assert')
.github/workflows/test.yml      # push + pull_request → npm test on Node 20
```

Facts that constrain the design:

- **No `"type": "module"` in `package.json`** → the package is CommonJS. The existing
  test confirms it (`require(...)`).
- **No source directory exists yet.** This item creates the first one, so it sets the
  convention for the repo.
- **No dependencies, no test framework.** The gate is Node's built-in test runner via
  `node --test`, which discovers `**/*.test.js` recursively from the repo root.
- **CI pins Node 20**; local development here saw Node 25. Both support the built-in
  runner and the discovery pattern above, so nothing in this design may depend on a
  feature newer than Node 20.
- **There is no project `CLAUDE.md`** and no project-level skills directory. Conventions
  come from the scaffold itself and from the user-scope `docs/superpowers/` layout.

## Requirements

**Functional**

- Export a function `subtract(a, b)` that returns the arithmetic difference `a - b`.
- The function is pure: no I/O, no mutation, no global state, no side effects.

**Non-functional**

- `npm test` passes locally and in the Node 20 CI job.
- Zero new runtime or dev dependencies.
- CommonJS, matching the existing scaffold.
- The layout must let item 2 add `divide(a, b)` by editing the same two files and
  nothing else — no restructuring, no new module, no test-harness change.

## Approaches considered

**A. Single shared arithmetic module — `src/math.js` + `test/math.test.js`.** *(chosen)*
One module exporting an object of arithmetic functions; one matching test file. Item 2
appends `divide` to the same export and a second `describe`/`test` block to the same
test file. Adds a `src/` directory, which is the only structural decision in the change.
Cost: introduces two files instead of one. Benefit: it is the layout the board context
explicitly anticipates ("expect to share the same util module and test file"), and it
scales to item 2 with no churn.

**B. One file per operation — `src/subtract.js`, `src/divide.js`.** Maximally isolated;
zero merge surface between the two lanes. Rejected because it contradicts the stated
expectation that both items share a module, and because it front-loads a
file-per-function convention that a two-function repo does not need. The lanes are
sequential anyway (item 2 is gated on item 1 merging), so the merge-surface benefit is
worth nothing here.

**C. Root-level `index.js`.** Fewest files, no new directory. Rejected: it conflates the
package entry point with a utility module, and the moment a second concern appears the
repo has to be restructured — exactly the churn item 2 should not have to absorb.

## Design

### Module

`src/math.js`, CommonJS:

- Defines `subtract(a, b)` returning `a - b`.
- Exports via `module.exports = { subtract }` — an object literal, so item 2 adds one
  identifier to the braces and one function above it.
- Carries a short doc comment naming the parameters and the return value. Nothing more.

### Test

`test/math.test.js`, CommonJS, mirroring the import style already in
`test/placeholder.test.js` (`require('node:test')`, `require('node:assert')` — not the
`strict` variant, so the two test files read the same way):

Cases, all asserted with `assert.strictEqual`:

- positive result — `subtract(5, 3) === 2`
- negative result — `subtract(3, 5) === -2`
- zero result — `subtract(4, 4) === 0`
- negative operands — `subtract(-2, -5) === 3`

**Decimal cases are excluded** — this is the one real trap in the change, so it is a
decision rather than a judgement call left to the implementer. Asserting
`subtract(0.3, 0.1) === 0.2` fails, because the IEEE-754 result is
`0.19999999999999998`, and a red gate from that would be pure noise against the purpose
of this exercise. The four integer cases are sufficient. If a decimal case is ever added
later, it must use exactly-representable binary fractions — e.g.
`subtract(0.5, 0.25) === 0.25`.

### Error handling

**None, by deliberate choice.** No type checks, no coercion guards, no throwing on
non-numeric input. `subtract` returns whatever `a - b` evaluates to, including `NaN`
when given non-numbers.

This is the one place where a "be thorough" instinct would actively damage the item.
Validation would mean inventing an error contract — which error type, which message,
which inputs count as invalid — that no caller exists to constrain, and item 2 would
then inherit it. If a future caller needs validation, it gets specified against that
caller's needs.

### Data flow

Trivial and worth stating only to be explicit: `test/math.test.js` requires
`../src/math.js`, calls `subtract` with literal operands, and asserts on the return
value. Nothing else in the repo imports the module.

## Open questions, and how they were resolved

These were the live forks. Each was resolvable from the scaffold or the board context,
so none blocks the item.

1. **Module system — CommonJS or ESM?** → **CommonJS.** `package.json` has no
   `"type": "module"` and the existing test uses `require`. Switching to ESM would mean
   editing `package.json` and rewriting `placeholder.test.js`, which is a repo-wide
   change smuggled into a toy item.
2. **`src/` or `lib/`?** → **`src/`.** Neither is more correct; `src/` is picked so the
   choice is made once, in writing, rather than being re-litigated in item 2. This is
   recorded as an arbitrary-but-fixed decision.
3. **One module for both operations, or one file per operation?** → **One module.** The
   board context states items 1 and 2 share the util module and test file.
4. **Should `subtract` validate its inputs?** → **No.** See *Error handling* above.
5. **Does `divide`'s divide-by-zero policy need deciding now?** → **No.** JavaScript's
   `/` returns `Infinity` / `NaN` rather than throwing, so `divide` has a real design
   question — whether to pass that through or reject a zero divisor. It belongs to item
   2's spec, decided against item 2's requirements. Pre-deciding it here would bind a
   spec that has not been written.
6. **Should `test/placeholder.test.js` be deleted once a real test exists?** → **No.**
   It is arguably redundant afterward, but removing it is unrelated cleanup, and it
   doubles as a canary that the runner itself is discovering tests. Explicitly out of
   scope.

## Scope

**In scope**

- `src/math.js` — new; `subtract` and its export.
- `test/math.test.js` — new; the cases above.
- This spec document.
- The implementation plan document written against this spec, which lands on the same
  branch.

**Out of scope**

- `divide` or any other operation (item 2).
- Input validation, error types, TypeScript, JSDoc typedefs, `.d.ts`.
- Deleting or editing `test/placeholder.test.js`.
- Any change to `package.json`, `.github/workflows/test.yml`, linting, formatting, or
  coverage tooling.
- README or usage documentation — nothing consumes this package.

## Success criteria

1. `npm test` passes locally on Node 20+ and in the GitHub Actions `test` job.
2. Both `test/math.test.js` and `test/placeholder.test.js` are discovered and reported
   by the runner — a passing run that silently skipped the new file is a failure.
3. `subtract(5, 3) === 2`, and the sign, zero, and negative-operand cases hold.
4. `git diff main...feat/toy-subtract-util --stat` shows exactly four added files — this
   spec, the implementation plan, `src/math.js`, and `test/math.test.js` — with no
   modifications and no new dependencies. The plan document counts because it is
   committed to the same branch and rides into the PR alongside the spec.
5. Item 2 can add `divide` by editing only `src/math.js` and `test/math.test.js`.
6. The branch reaches an open PR against protected `main` with green gates — the actual
   objective of the exercise.
