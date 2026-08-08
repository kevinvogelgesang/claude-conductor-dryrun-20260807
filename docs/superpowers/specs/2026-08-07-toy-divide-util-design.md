# Spec: toy — `divide(a, b)` utility

**Date:** 2026-08-07
**Board item:** `toy: divide util` (item 2 of 2, `conductor-dryrun-b-clone` roadmap)
**Branch:** `feat/toy-divide-util`
**Base SHA:** `8143f1d40915e7120d6c00634317015d916a8167` (the merge of item 1)
**Depends on:** `toy: subtract util` — merged, and is this branch's base.

## Purpose

Add a `divide(a, b)` arithmetic utility with passing unit tests.

Like item 1, the feature is deliberately trivial and its real job is to exercise the
claude-conductor pipeline end to end — here specifically the `dependsOn` promotion path
and the one-time merge grant, on a branch based on an already-merged sibling rather than
on a bare scaffold. The same two constraints from item 1 still bind: the change must be
real enough to be reviewable, and small enough that nothing in it can fail for reasons
unrelated to the pipeline.

Item 1 additionally left this item one genuine design decision — the divide-by-zero
policy — which it deferred on the record rather than pre-deciding. Resolving that is the
substantive content of this spec.

## Current state

Item 1 shipped at `8143f1d` and this branch inherits its layout. Verified by reading the
files on this lane, not assumed:

```
package.json                   # private, no "type": "module", scripts.test = "node --test"
src/math.js                    # subtract(a, b); module.exports = { subtract }
test/math.test.js              # 4 integer subtract cases, assert.strictEqual
test/placeholder.test.js       # canary that the runner is discovering tests
.github/workflows/test.yml     # push + pull_request → npm test on Node 20
```

Facts that constrain this design:

- **The layout item 1 chose already fits.** `src/math.js` ends in
  `module.exports = { subtract }` — an object literal explicitly shaped to gain a second
  key — and `test/math.test.js` is a flat list of top-level `test(...)` calls that a
  second group appends to. **Adding `divide` therefore means editing exactly
  `src/math.js` and `test/math.test.js` and nothing else.** No new module, no new
  directory, no restructuring, no test-harness change. Item 1's success criterion 5 holds
  as written; there is no finding to report against it.
- **CommonJS**, unchanged: no `"type": "module"`, existing files use `require`.
- **Zero dependencies**, unchanged. The gate is `node --test`, which discovers
  `**/*.test.js` from the repo root.
- **CI pins Node 20; this lane runs Node 25.9.0.** Nothing here may depend on a feature
  newer than Node 20, and nothing may depend on default-reporter output, which differs
  between the two (see *Success criteria*).
- **No project `CLAUDE.md`, no `AGENTS.md`, no `.claude/skills/`.** Re-confirmed on this
  lane, not carried over from item 1's report.

## Requirements

**Functional**

- Export a function `divide(a, b)` that returns the arithmetic quotient `a / b`.
- The function is pure: no I/O, no mutation, no global state, no side effects.
- Its behaviour when `b` is `0` is **specified and covered by tests**, not incidental.
- `subtract` keeps its current signature and behaviour, and its four existing tests keep
  passing unchanged.

**Non-functional**

- `npm test` passes locally and in the Node 20 CI job.
- Zero new runtime or dev dependencies.
- CommonJS, matching the existing scaffold.
- Additive-only edits to the two existing source/test files: no line of item 1's code or
  tests is rewritten.

## The design decision: divide by zero

Item 1's spec (open question 5) deferred this deliberately: "JavaScript's `/` returns
`Infinity` / `NaN` rather than throwing, so `divide` has a real design question — whether
to pass that through or reject a zero divisor. It belongs to item 2's spec." That
deferral was reviewed and endorsed. This is the decision.

The observed behaviour, verified on this lane with Node 25.9.0:

| expression | result      |
| ---------- | ----------- |
| `1 / 0`    | `Infinity`  |
| `-1 / 0`   | `-Infinity` |
| `1 / -0`   | `-Infinity` |
| `-1 / -0`  | `Infinity`  |
| `0 / 0`    | `NaN`       |

So the sign of an infinite quotient depends on the signs of *both* operands, and only a
zero numerator over a zero divisor yields `NaN`. The doc comment must say it that way
(see *Module — `src/math.js`*).

### Options

**A. Pass the IEEE-754 result through, and pin it with tests.** *(chosen)*
`divide` is `a / b` and nothing more. `Infinity`, `-Infinity` and `NaN` are documented in
the JSDoc and asserted in the test file, so the behaviour is a stated contract rather
than an unexamined default.

**B. Throw on a zero divisor.** `divide(1, 0)` raises — `RangeError`, `TypeError`, or a
custom error.

**C. Return `null`/`undefined` on a zero divisor.** Sentinel instead of an exception.

### Decision and reasoning

**Option A.** Four reasons, in order of weight:

1. **A zero divisor is not invalid input — it is input with a defined result.** This is
   the distinction that decides the item. Item 1 refused *type* validation because
   rejecting a non-number means inventing a domain. But `0` is a perfectly valid `Number`
   and JavaScript's numeric model already specifies what `x / 0` is. Throwing would not
   be adding a missing safety check; it would be overriding an answer the language
   already gives. That is a much bigger claim, and nothing in this repo justifies it.
2. **Consistency with the precedent item 1 set on the record.** Item 1 chose no
   validation and no error contract, explicitly so that item 2 would not inherit one. An
   error contract introduced for `divide` alone would make the module internally
   inconsistent: one total function and one partial function, so a caller must wrap half
   the module's surface in `try`/`catch`. The board question asks whether the difference
   between the operations justifies that inconsistency. It does not — see reason 1: the
   operations do not actually differ in the relevant way, because neither has invalid
   inputs in the `Number` domain.
3. **Option B invents an uncontrained contract.** Which error class, which message, and
   does `NaN` from `0 / 0` throw too, or only the infinities? There is no caller to
   settle any of it, and every answer would be guessed. This is exactly the trap item 1
   documented under *Error handling*.
4. **Option C is the worst of both.** A sentinel changes the return type to
   `number | null`, silently propagates further than `Infinity` does (arithmetic on
   `null` coerces to `0`, so a bad quotient becomes a plausible-looking number), and is
   not idiomatic in a module with no other nullable return.

The real cost of Option A — that `Infinity` propagates into arithmetic a caller may not
expect — is acknowledged and accepted. There are no callers; when one appears that needs
a zero divisor rejected, the rejection gets specified against that caller's needs, at the
call site or in a wrapper. Adding it speculatively here is the "be thorough" instinct
that item 1 correctly identified as damaging to this kind of item.

**What makes this a decision rather than a shrug:** the difference between Option A and
doing nothing is the tests and the doc comment. The zero-divisor results are asserted
explicitly, so if someone later changes `divide` to throw, three tests go red and the
change is a visible contract break rather than a silent one.

## Design

### Module — `src/math.js`

Additive edit only:

- Add a `divide(a, b)` function returning `a / b`, placed after `subtract`.
- Extend the export to `module.exports = { subtract, divide };` — one identifier added to
  the existing object literal. Do not convert to `module.exports.divide = divide`.
- Carry a doc comment in the same style as `subtract`'s (`@param` / `@returns`), which
  additionally states the zero-divisor behaviour per IEEE-754, distinguishing the two
  cases: a **non-zero** `a` divided by zero is `Infinity` or `-Infinity`, signed by both
  operands — negative when exactly one of `a` and the zero divisor is negative, so
  `1 / 0` and `-1 / -0` are `Infinity` while `-1 / 0` and `1 / -0` are `-Infinity`;
  `0 / 0` is `NaN`. Do not write "`Infinity`, `-Infinity`, or `NaN` for `0 / 0`" — that
  conflates the two cases, and `0 / 0` is only ever `NaN`. No validation, no coercion
  guards, no throwing.
- `subtract` and its doc comment are not touched.

### Test — `test/math.test.js`

Additive edit only:

- Extend the existing destructured require to
  `const { subtract, divide } = require('../src/math');`.
- Append `divide` cases below the four existing `subtract` tests. Keep the existing flat
  top-level `test(...)` style and `assert.strictEqual` — do not introduce `describe`
  blocks or `node:assert/strict`, which would restyle item 1's tests.
- The four `subtract` tests are unchanged, character for character.

Cases (seven), all `assert.strictEqual`:

| case                        | assertion                            |
| --------------------------- | ------------------------------------ |
| exact positive quotient     | `divide(6, 3) === 2`                 |
| negative quotient           | `divide(-6, 3) === -2`               |
| two negative operands       | `divide(-6, -3) === 2`               |
| exact fractional quotient   | `divide(7, 2) === 3.5`               |
| positive divided by zero    | `divide(1, 0) === Infinity`          |
| negative divided by zero    | `divide(-1, 0) === -Infinity`        |
| zero divided by zero        | `divide(0, 0)` is `NaN`              |

### Floating-point and signed-zero hazards — decided here, not left to the implementer

Item 1 pre-decided its one trap (decimal operands) rather than leaving it as a judgement
call. Division has two, both verified on this lane rather than reasoned about:

1. **Inexact decimal operands.** `0.3 / 0.1` is `2.9999999999999996`, not `3` — the same
   IEEE-754 hazard that kept decimals out of item 1's tests. **Every quotient asserted
   above is exactly representable in binary floating point** (`2`, `-2`, `3.5`), so no
   case depends on rounding. If a further case is ever added, it must divide by a power
   of two or produce an exact integer.

2. **Signed zero — the trap specific to division.** `assert.strictEqual` compares with
   `Object.is`, so `Object.is(-0, 0)` is `false` and **`assert.strictEqual(0 / -5, 0)`
   fails** (verified: "Expected values to be strictly equal"). Any case whose quotient is
   `-0` — a zero numerator with a negative divisor, e.g. `divide(0, -5)` — would go red
   for a reason that has nothing to do with the code. **No such case is in the table
   above, and none may be added.** This is the reason there is no "zero numerator" case:
   `divide(0, 5) === 0` would be safe, but it sits one sign flip away from a red gate for
   no coverage benefit.

The same `Object.is` semantics work *in our favour* for `NaN`: `assert.strictEqual(0 / 0,
NaN)` **passes** (verified), because `Object.is(NaN, NaN)` is `true`. So the `0 / 0` case
may be written as `assert.strictEqual(divide(0, 0), NaN)`; `assert.ok(Number.isNaN(...))`
is equally acceptable. `Object.is` has been `strictEqual`'s comparison since Node 10, so
this holds on the Node 20 CI pin as well as on this lane's Node 25.

### Data flow

Unchanged in shape from item 1: `test/math.test.js` requires `../src/math`, calls the
exported functions with literal operands, and asserts on return values. Nothing else in
the repo imports the module.

## Open questions, and how they were resolved

1. **Divide-by-zero policy?** → **Pass through the IEEE-754 result, documented and
   tested.** See *The design decision* above. This is item 1's deferred question, now
   closed.
2. **Does `divide` validate its inputs (non-numbers)?** → **No**, unchanged from item 1.
   `divide('a', 2)` returns `NaN` and that is fine. No test asserts it — the zero cases
   already pin the `NaN` path, and a non-numeric case would imply a type contract the
   module does not have.
3. **Does the layout need to change?** → **No.** Item 1's object-literal export and
   single test file absorb `divide` with two edited files. Stated explicitly because the
   board asked for a finding if the answer were otherwise; it is not.
4. **Extract `subtract`/`divide` into separate modules now that there are two?** → **No.**
   Two pure one-liners do not warrant it, and restructuring item 1's shipped files inside
   a toy item would put unrelated churn into the diff under review.
5. **Should the new tests use `describe` to group by operation?** → **No.** Item 1's file
   is flat top-level `test(...)` calls; adding a `describe` for `divide` alone would be
   asymmetric, and grouping `subtract` too would rewrite shipped, passing tests.
6. **Delete `test/placeholder.test.js` now that two real test files' worth of cases
   exist?** → **No**, same as item 1: unrelated cleanup, and it stays useful as a canary
   that the runner is discovering tests at all.
7. **Any change to `package.json` or the CI workflow?** → **No.** `node --test` already
   discovers the existing test file; nothing about adding cases to it needs new config.

## Scope

**In scope**

- `src/math.js` — modified; add `divide` and one key to the export object.
- `test/math.test.js` — modified; extend the require, append seven cases.
- This spec document.
- The implementation plan written against this spec, which lands on the same branch.

**Out of scope**

- Any further operation (`add`, `multiply`, …) — not on the roadmap.
- Input validation, error types, sentinel returns, TypeScript, JSDoc typedefs, `.d.ts`.
- Editing or deleting `test/placeholder.test.js`, or restyling item 1's `subtract` code
  or tests.
- Any change to `package.json`, `.github/workflows/test.yml`, linting, formatting, or
  coverage tooling.
- README or usage documentation — nothing consumes this package.
- Pushing, merging, opening the PR, deploying — conductor authority.

## Success criteria

1. **`npm test` exits `0`** on this lane and in the GitHub Actions `test` job. The exit
   code is the criterion. No criterion here asserts on test-runner *output text*: the
   lane runs Node 25 and CI pins Node 20, whose default reporters differ (spec-style
   `ℹ pass N` vs TAP `# pass N`), so reporter text is not a stable contract.
2. **All twelve tests are discovered and pass** — 4 existing `subtract` + 7 new `divide`
   + 1 `placeholder`. Verify by running `node --test --test-reporter=spec`, which pins
   the reporter explicitly and prints one `✔ <test name>` line per passing test, and
   confirming twelve such lines with `fail 0`. A green run reporting fewer than twelve
   tests is a failure — it means cases were not discovered.
3. **Every assertion in the *Test* table above holds**, including the three zero-divisor
   cases.
4. **The four `subtract` tests still pass, unmodified.** `git diff main...HEAD --
   test/math.test.js` shows added lines only within the existing test bodies' region —
   no deletions other than the one require line being extended.
5. **`git diff main...HEAD --stat` shows exactly four changed files** — two added and two
   modified, no more:
   - added: `docs/superpowers/specs/2026-08-07-toy-divide-util-design.md`
   - added: `docs/superpowers/plans/2026-08-07-toy-divide-util.md`
   - modified: `src/math.js`
   - modified: `test/math.test.js`

   The spec and plan documents are counted because they ride this branch into the PR —
   item 1's spec undercounted by omitting them and its real diff was four files, not
   three. `package.json`, `.github/workflows/test.yml` and `test/placeholder.test.js` must
   not appear.
6. **No new dependencies**: `git diff main...HEAD -- package.json` is empty and no
   `package-lock.json` exists.
7. The branch reaches an open PR against protected `main` with green gates — the
   objective of the exercise, and conductor authority rather than implementer work.
