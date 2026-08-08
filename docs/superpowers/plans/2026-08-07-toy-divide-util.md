# toy — `divide(a, b)` utility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `divide(a, b)` arithmetic utility to the existing shared CommonJS math module, covered by seven unit tests that pass under `npm test`.

**Architecture:** No new files and no new directories. Item 1 (`toy: subtract util`, merged at `8143f1d`) deliberately shaped `src/math.js` to end in the object literal `module.exports = { subtract }` and `test/math.test.js` to be a flat list of top-level `test(...)` calls, precisely so this item lands as **additive edits to those two files**. `divide` is one function plus one identifier in the export braces; the tests are seven `test(...)` blocks appended below the four `subtract` blocks.

**Tech Stack:** Node.js (CommonJS, no `"type": "module"`), `node:test` + `node:assert` built-ins, `npm test` → `node --test`. Zero dependencies.

**Spec:** `docs/superpowers/specs/2026-08-07-toy-divide-util-design.md` (accepted; Codex-reviewed and accepted after two rounds). The spec is authoritative; nothing in it is re-litigated here.

**Item 1 reference:** `docs/superpowers/specs/2026-08-07-toy-subtract-util-design.md` and `docs/superpowers/plans/2026-08-07-toy-subtract-util.md` — read for conventions only, not for scope.

## Global Constraints

Every constraint below is a decision the spec already locked. A fresh-context implementer must treat them as fixed and must not re-open any of them.

- **Two files change, both by addition.** `src/math.js` and `test/math.test.js`. No new module, no new directory, no restructuring, no test-harness change. Do not split `subtract`/`divide` into separate modules.
- **Additive-only edits.** No line of item 1's code or tests is rewritten, with exactly one exception: the destructured require in `test/math.test.js` is extended from `{ subtract }` to `{ subtract, divide }`. Everything else is appended.
- **Divide by zero passes the IEEE-754 result through.** `divide` is `a / b` and nothing more. **Do not throw, do not validate, do not return a sentinel.** The decisive reason: `a / b` is the established JavaScript numeric contract, and a zero divisor is not invalid input — it is input with a defined result, so throwing would *override* an answer the language already gives rather than add a missing safety check. (The secondary, supporting reason is consistency: an error contract on `divide` alone would leave the module with one total and one partial function.)
- **The pass-through is pinned by three explicit zero-divisor tests *and* a JSDoc comment.** That combination is what distinguishes a deliberate contract from an oversight. **Neither half is optional** — do not drop the tests because the doc comment says it, and do not drop the doc comment because the tests cover it.
- **Exactly seven `divide` test cases**, the ones in Task 1 Step 1. Every asserted quotient (`2`, `-2`, `2`, `3.5`, `Infinity`, `-Infinity`, `NaN`) is exactly representable — nothing depends on rounding.
- **No decimal operands.** `0.3 / 0.1` is `2.9999999999999996`, not `3` (verified on this lane). If any further case were ever added it would have to divide by a power of two or yield an exact integer — but no case may be added by this plan.
- **No case whose quotient is `-0`, and no zero-numerator case at all.** `assert.strictEqual` compares with `Object.is`, and `Object.is(-0, 0)` is `false`, so `assert.strictEqual(0 / -5, 0)` **fails** — verified on this lane ("Expected values to be strictly equal"). `divide(0, 5) === 0` would be safe but sits one sign flip from a red gate for no coverage benefit, so it is deliberately absent.
- **`assert.strictEqual(divide(0, 0), NaN)` passes** by those same `Object.is` semantics (`Object.is(NaN, NaN)` is `true`) — verified on this lane. **No `Number.isNaN` wrapper is needed.** `Object.is` has been `strictEqual`'s comparison since Node 10, so this holds on the Node 20 CI pin as well as this lane's Node 25.9.0.
- **CommonJS only.** `require(...)` / `module.exports`. Do not add `"type": "module"`, do not use `import`/`export`.
- **Zero dependencies.** No `npm install`, no change to `package.json`.
- **Node 20 floor.** CI pins Node 20 (`.github/workflows/test.yml`); this lane runs Node 25.9.0. Use no feature newer than Node 20, and never gate on default-reporter text (see the next constraint).
- **The pass criterion for `npm test` is its exit code, never reporter output.** Exit `0` is what the conductor gate and the GitHub Actions job evaluate, and it is the only thing true on both Node versions — Node 25 prints spec-style `ℹ pass N`, the Node 20 pin prints TAP `# pass N`. Literal output text may be asserted **only** where the reporter is pinned on the command line (`node --test --test-reporter=spec`).
- **Assertion style unchanged:** `require('node:assert')` — the plain module, *not* `node:assert/strict` — and `assert.strictEqual`. No `describe` blocks. Restyling item 1's tests is out of scope.
- **Do not touch** `package.json`, `.github/workflows/test.yml`, or `test/placeholder.test.js`. `placeholder.test.js` stays as the canary that the runner is discovering tests at all.
- **Do not push, merge, open a PR, or deploy.** Conductor authority.

---

### Task 1: `divide` in the shared math module

Extends the two existing files. One TDD cycle.

**Files:**
- Modify: `src/math.js`
- Test: `test/math.test.js` (modify — extend the require, append seven cases)
- Reference only, do not modify: `test/placeholder.test.js`, `package.json` (`scripts.test` = `node --test`), `.github/workflows/test.yml`

**Interfaces:**
- Consumes: `src/math.js` as shipped by item 1 — `module.exports = { subtract }`.
- Produces: `module.exports = { subtract, divide }`, where `divide(a: number, b: number) => number` returns `a / b`, including the IEEE-754 results for a zero divisor. Nothing else in the repo imports the module; this is the last item on the roadmap.

- [ ] **Step 1: Write the failing tests**

Edit `test/math.test.js`. Make exactly two changes and no others.

First, extend the destructured require on line 3 from

```js
const { subtract } = require('../src/math');
```

to

```js
const { subtract, divide } = require('../src/math');
```

Second, **append** the following seven blocks to the end of the file, below the four existing `subtract` tests. Do not reorder, reindent, or otherwise edit those four blocks — they must remain character for character identical.

```js

test('divide returns an exact positive quotient', () => {
  assert.strictEqual(divide(6, 3), 2);
});

test('divide returns a negative quotient', () => {
  assert.strictEqual(divide(-6, 3), -2);
});

test('divide returns a positive quotient for two negative operands', () => {
  assert.strictEqual(divide(-6, -3), 2);
});

test('divide returns an exact fractional quotient', () => {
  assert.strictEqual(divide(7, 2), 3.5);
});

test('divide returns Infinity for a positive numerator over zero', () => {
  assert.strictEqual(divide(1, 0), Infinity);
});

test('divide returns -Infinity for a negative numerator over zero', () => {
  assert.strictEqual(divide(-1, 0), -Infinity);
});

test('divide returns NaN for zero over zero', () => {
  assert.strictEqual(divide(0, 0), NaN);
});
```

The last three blocks are the zero-divisor contract. They are not optional and their expected values are not negotiable — `divide(1, 0)` is `Infinity`, `divide(-1, 0)` is `-Infinity`, `divide(0, 0)` is `NaN`, all verified on this lane.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test; echo "exit=$?"`

Expected: FAIL, `exit=1`. `divide` is not yet exported, so the destructured binding is `undefined` and each of the seven new tests fails with `TypeError: divide is not a function` (verified on this lane). The four `subtract` tests and `placeholder` still pass — the overall run is red.

If the run is green, the seven blocks were not saved or not discovered. Re-check the file and re-run before continuing.

- [ ] **Step 3: Write the minimal implementation**

Edit `src/math.js`. Append the `divide` function after `subtract`, then extend the existing export object literal — do **not** convert it to `module.exports.divide = divide`, and do not touch `subtract` or its doc comment.

After the edit, the file below its existing `subtract` block reads exactly:

```js
/**
 * Divide a by b.
 *
 * A zero divisor is not rejected: the IEEE-754 result is passed through. A
 * non-zero `a` divided by zero is `Infinity` or `-Infinity` — negative when
 * exactly one of `a` and the zero divisor is negative, so `1 / 0` and `-1 / -0`
 * are `Infinity` while `-1 / 0` and `1 / -0` are `-Infinity`. `0 / 0` is `NaN`.
 *
 * @param {number} a - the dividend
 * @param {number} b - the divisor
 * @returns {number} the quotient `a / b`
 */
function divide(a, b) {
  return a / b;
}

module.exports = { subtract, divide };
```

Copy the doc comment's zero-divisor wording **faithfully**. It was verified against the runtime and re-verified in review, and getting the signs wrong is the single easiest way to ship an incorrect doc comment. In particular do **not** collapse it to "`Infinity`, `-Infinity`, or `NaN`" — that conflates the two cases, and `0 / 0` is the only expression here that yields `NaN`. Add no validation, no coercion guard, and no third function.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test; echo "exit=$?"`

Expected: PASS. **The pass criterion is the exit code: `exit=0`.** That is what the conductor gate and CI evaluate — do not gate on reporter text.

Informationally, the summary should count twelve tests (4 `subtract` + 7 `divide` + 1 `placeholder`) with zero failures. The prefix on those count lines depends on the default reporter for the Node in use — spec-style `ℹ pass 12` on this lane's Node 25, TAP `# pass 12` under the Node 20 CI pin. Both are correct; neither is a pass condition.

- [ ] **Step 5: Commit**

```bash
git add src/math.js test/math.test.js
git commit -m "feat: add divide(a, b) math utility with tests"
```

---

### Task 2: Verify the change against the spec's success criteria

No code is written in this task. It exists because two of the spec's success criteria — test discovery, and the exact shape of the branch diff — can pass silently-wrong, and are worth an explicit gate before the branch goes to review.

**Files:**
- Create: none
- Modify: none
- Test: none — this task runs verification commands only

**Interfaces:**
- Consumes: the committed `src/math.js` and `test/math.test.js` from Task 1.
- Produces: nothing consumed by later tasks. This is the final task.

- [ ] **Step 1: Confirm all twelve tests are discovered, by test name**

Run: `node --test --test-reporter=spec` from the repo root.

The reporter is pinned on the command line here, so its output text **is** a stable contract for this step (unlike bare `npm test`). It prints one `✔ <test name>` line per passing test — it names *tests*, not source files — so discovery is confirmed by the set of names.

Expected: twelve `✔` lines — the four existing `subtract` names, the seven `divide` names from Task 1 Step 1, and `placeholder` — followed by `ℹ tests 12`, `ℹ pass 12`, `ℹ fail 0`.

A green run reporting fewer than twelve is a **failure**: it means cases were not discovered. (Before Task 1 lands, this command reports five on this branch — verified.)

- [ ] **Step 2: Confirm the gate command passes**

Run: `npm test; echo "exit=$?"`

Expected: `exit=0`. This is the exact command the conductor gate and the GitHub Actions `test` job run, and the exit status is the only thing either evaluates. Do not assert any reporter line here — the default reporter differs between this lane's Node 25 and the workflow's Node 20 pin.

- [ ] **Step 3: Confirm the branch diff is exactly four files, two added and two modified**

Run: `git diff main...HEAD --stat` and `git diff main...HEAD --name-only`

Expected: exactly four paths, no more —

| path | status |
| ---- | ------ |
| `docs/superpowers/specs/2026-08-07-toy-divide-util-design.md` | **added** |
| `docs/superpowers/plans/2026-08-07-toy-divide-util.md` | **added** |
| `src/math.js` | **modified** |
| `test/math.test.js` | **modified** |

The spec and plan documents are counted because they ride this branch into the PR. Item 1's spec undercounted by omitting them and it cost a review round — do not repeat that. Confirm the added/modified split with `git diff main...HEAD --name-status` (expect `A`, `A`, `M`, `M`).

`package.json`, `.github/workflows/test.yml` and `test/placeholder.test.js` must **not** appear. If any does, revert it with `git checkout main -- <path>` — modifying them is out of scope.

- [ ] **Step 4: Confirm item 1's tests were not rewritten**

Run: `git diff main...HEAD -- test/math.test.js`

Expected: added lines only, plus **exactly one** deleted line — the old `const { subtract } = require('../src/math');`, replaced by the two-identifier version. No other `-` line may appear. Any additional deletion means one of the four `subtract` blocks was reflowed or restyled; restore it before continuing.

Run: `git diff main...HEAD -- src/math.js`

Expected: added lines only, plus exactly one deleted line — the old `module.exports = { subtract };`. `subtract`'s body and doc comment must show no `-` lines.

- [ ] **Step 5: Confirm no dependencies were added**

Run: `git diff main...HEAD -- package.json` and `git status --porcelain`

Expected: the first prints nothing (no change to `package.json`, therefore no new dependencies); the second prints nothing (clean tree, everything committed). There is no `package-lock.json` in this repo and none should have been created — if one appears, delete it, since nothing was installed.

- [ ] **Step 6: Nothing to commit**

Verification only. If Steps 1–5 all met expectations, the branch is ready for gates and branch-review. Do not push, merge, or open a PR — that is conductor authority.

---

## Self-Review

**Spec coverage.** Every spec requirement maps to a step: `divide(a, b)` returning `a / b` and its purity → Task 1 Step 3; the export extended to the object literal `{ subtract, divide }` → Task 1 Step 3; the zero-divisor doc comment with correct sign wording → Task 1 Step 3 and Global Constraints; the extended destructured require → Task 1 Step 1; the seven cases in the spec's table, in the spec's order, with `assert.strictEqual` and plain `node:assert` → Task 1 Step 1; the three zero-divisor assertions → Task 1 Step 1; no validation, no throwing, no sentinel → Global Constraints and Task 1 Step 3; no decimal cases and no `-0`/zero-numerator case → Global Constraints; `subtract` unchanged (criterion 4) → Task 2 Step 4; `npm test` exits 0 on this lane and the Node 20 CI pin (criterion 1) → Task 1 Step 4 and Task 2 Step 2; twelve tests discovered (criterion 2) → Task 2 Step 1; four changed files, two added and two modified (criterion 5) → Task 2 Step 3; zero new dependencies (criterion 6) → Task 2 Step 5; `placeholder.test.js`, `package.json` and the workflow untouched → Global Constraints, enforced at Task 2 Step 3. Criterion 7 (open PR, green gates) is conductor authority, deliberately outside this plan.

**Reporter-text discipline.** Only Task 2 Step 1 asserts on output text, and only because it pins `--test-reporter=spec` on the command line. Both `npm test` steps (Task 1 Step 4, Task 2 Step 2) gate on the exit code and explicitly flag the Node 25 `ℹ` / Node 20 TAP `#` divergence as informational.

**Verified, not assumed.** Run on this lane at Node 25.9.0 before writing this plan: `1/0 → Infinity`, `-1/0 → -Infinity`, `1/-0 → -Infinity`, `-1/-0 → Infinity`, `0/0 → NaN`, `6/3 → 2`, `-6/3 → -2`, `-6/-3 → 2`, `7/2 → 3.5`; `assert.strictEqual(0/0, NaN)` passes; `assert.strictEqual(0/-5, 0)` fails; the pre-implementation `TypeError: divide is not a function`; the current `node --test --test-reporter=spec` summary (`ℹ tests 5` / `ℹ pass 5` / `ℹ fail 0`, five `✔` lines) and `npm test` exit `0`.

**Placeholder scan.** No TBD/TODO, no "add appropriate error handling", no "similar to Task N". Both edits appear in full as literal code blocks; every run command is literal with a stated expected result.

**Type consistency.** Two exported identifiers, `subtract` and `divide`, spelled identically in the module, the export object, and the test's destructured require. Require path `'../src/math'` is unchanged and still resolves to `src/math.js`. The test count 12 (4 + 7 + 1) is consistent across Task 1 Step 4, Task 2 Step 1 and Task 2 Step 2. The changed-file count 4 (2 added + 2 modified) is consistent between the spec's criterion 5 and Task 2 Step 3.
