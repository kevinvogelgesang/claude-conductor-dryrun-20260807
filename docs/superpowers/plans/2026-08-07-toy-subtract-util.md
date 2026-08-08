# toy — `subtract(a, b)` utility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `subtract(a, b)` arithmetic utility in a new shared CommonJS math module, covered by four integer unit tests that pass under `npm test`.

**Architecture:** One new source file `src/math.js` exporting an object literal (`module.exports = { subtract }`), and one new test file `test/math.test.js` using Node's built-in test runner. `src/` is created by this change and is the repo's first source directory. The object-literal export exists so board item 2 (`toy: divide util`) can add `divide` by adding one function and one identifier to the braces, plus one test block — touching only these same two files.

**Tech Stack:** Node.js (CommonJS, no `"type": "module"`), `node:test` + `node:assert` built-ins, `npm test` → `node --test`. Zero dependencies.

**Spec:** `docs/superpowers/specs/2026-08-07-toy-subtract-util-design.md` (accepted, zero review findings). The spec is authoritative; nothing in it is re-litigated here.

## Global Constraints

- **CommonJS only.** `require(...)` / `module.exports`. Do not add `"type": "module"` and do not use `import`/`export` syntax.
- **Zero dependencies.** No `npm install`, no additions to `package.json` (neither `dependencies` nor `devDependencies`).
- **Node 20 floor.** CI pins Node 20 (`.github/workflows/test.yml`). Use no language or runtime feature newer than Node 20.
- **Do not modify any existing file.** `package.json`, `.github/workflows/test.yml`, and `test/placeholder.test.js` are all untouched. This change is additive only.
- **No input validation on `subtract`.** No type checks, no coercion guards, no throwing. Deliberate per spec — validation would invent an error contract with no caller to constrain it, and item 2 would inherit it.
- **No decimal test cases.** `subtract(0.3, 0.1) === 0.2` fails under IEEE-754 (actual: `0.19999999999999998`). Integer cases only.
- **No `divide`, no divide-by-zero policy.** Item 2's scope; adding it here is out of scope.
- **Assertion style:** `require('node:assert')` — the plain module, *not* `node:assert/strict` — so the new test file reads the same way as the existing `test/placeholder.test.js`. Assert with `assert.strictEqual`.
- **Test discovery:** `node --test` discovers `**/*.test.js` from the repo root. The filename must end in `.test.js` and live where the runner will find it (`test/`).

---

### Task 1: `subtract` in a shared math module

Creates both files and the `src/` directory. Fold the directory creation into this task — it has no separate test cycle.

**Files:**
- Create: `src/math.js`
- Test: `test/math.test.js` (create)
- Reference only, do not modify: `test/placeholder.test.js` (import-style reference), `package.json` (`scripts.test` = `node --test`)

**Interfaces:**
- Consumes: nothing — this is the first task and the repo has no source modules yet.
- Produces: module `src/math.js` with `module.exports = { subtract }`, where `subtract(a: number, b: number) => number` returns `a - b`. Board item 2 consumes this export shape to add `divide(a, b)`.

- [ ] **Step 1: Write the failing test**

Create `test/math.test.js` with exactly this content. The four cases are the spec's four cases: positive result, negative result, zero result, negative operands.

```js
const { test } = require('node:test');
const assert = require('node:assert');
const { subtract } = require('../src/math');

test('subtract returns a positive difference', () => {
  assert.strictEqual(subtract(5, 3), 2);
});

test('subtract returns a negative difference', () => {
  assert.strictEqual(subtract(3, 5), -2);
});

test('subtract returns zero for equal operands', () => {
  assert.strictEqual(subtract(4, 4), 0);
});

test('subtract handles negative operands', () => {
  assert.strictEqual(subtract(-2, -5), 3);
});
```

Note the require path is `'../src/math'` — relative to `test/`, no file extension, matching CommonJS resolution.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm test`

Expected: FAIL. `test/math.test.js` errors at require time with `Error: Cannot find module '../src/math'` (`MODULE_NOT_FOUND`), because `src/math.js` does not exist yet. `test/placeholder.test.js` still passes — the overall run is red.

If instead the run is green, the new file was not discovered: check the filename is exactly `test/math.test.js` and re-run before continuing.

- [ ] **Step 3: Write the minimal implementation**

Create `src/math.js` (creating the `src/` directory in the process) with exactly this content:

```js
/**
 * Arithmetic helpers.
 */

/**
 * Subtract b from a.
 *
 * @param {number} a - the minuend
 * @param {number} b - the subtrahend
 * @returns {number} the difference `a - b`
 */
function subtract(a, b) {
  return a - b;
}

module.exports = { subtract };
```

Do not add validation, coercion, or any second function. The object-literal export is load-bearing for item 2 — keep it in that form rather than `module.exports.subtract = subtract`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test`

Expected: PASS. The pass criterion is the **exit code**: `npm test` must exit `0` (check with `npm test; echo "exit=$?"`). That is what the conductor gate and CI evaluate — do not gate on reporter text.

Informationally, the summary should count five tests — the four `subtract` tests plus `placeholder` — reading `tests 5` / `pass 5` / `fail 0`. The prefix on those count lines depends on the default reporter for the Node in use: newer Node prints the spec reporter (`ℹ pass 5`), Node 20 prints TAP (`# pass 5`). Both are correct; neither is a pass condition.

- [ ] **Step 5: Commit**

```bash
git add src/math.js test/math.test.js
git commit -m "feat: add subtract(a, b) math utility with tests"
```

---

### Task 2: Verify the change against the spec's success criteria

No code is written in this task. It exists because two of the spec's success criteria (test discovery, and the exact shape of the branch diff) can pass silently-wrong and are worth an explicit gate before the branch goes to review.

**Files:**
- Create: none
- Modify: none
- Test: none — this task runs verification commands only

**Interfaces:**
- Consumes: `src/math.js` and `test/math.test.js` from Task 1, committed.
- Produces: nothing consumed by later tasks. This is the final task.

- [ ] **Step 1: Confirm all five tests are discovered, by test name**

Run: `node --test --test-reporter=spec` from the repo root.

The spec reporter prints one `✔ <test name>` line per passing test — it names *tests*, not source files — so discovery is confirmed by the set of test names, not by seeing file paths.

Expected: five `✔` lines, one per test — the four from `test/math.test.js` (`subtract returns a positive difference`, `subtract returns a negative difference`, `subtract returns zero for equal operands`, `subtract handles negative operands`) plus `placeholder` from the existing `test/placeholder.test.js` — followed by a summary reading `ℹ tests 5`, `ℹ pass 5`, `ℹ fail 0`.

A green run showing only `✔ placeholder` and `ℹ tests 1` is a **failure** — it means the new file was never discovered. (That single-test output is exactly what the command emits on this branch before Task 1 lands.)

- [ ] **Step 2: Confirm the gate command passes**

Run: `npm test`

Expected: exit code 0 (check with `npm test; echo "exit=$?"`). This is the exact command the conductor gate and the GitHub Actions `test` job run, and exit status is the only thing either one evaluates — so the exit code, not the reporter text, is the pass criterion here.

Informationally, the counts summary should read `tests 5` / `pass 5` / `fail 0`. Do not assert a specific line prefix: the default reporter differs by Node version, so those lines appear as `ℹ pass 5` on newer Node and as `# pass 5` (TAP) under the Node 20 pin in `.github/workflows/test.yml`.

- [ ] **Step 3: Confirm the branch diff is additive only**

Run: `git diff main...HEAD --stat`

Expected: added files only, zero modified files. Per the spec's success criterion 4, exactly four added files —

```
docs/superpowers/plans/2026-08-07-toy-subtract-util.md
docs/superpowers/specs/2026-08-07-toy-subtract-util-design.md
src/math.js
test/math.test.js
```

and nothing else. No entry for `package.json`, `.github/workflows/test.yml`, or `test/placeholder.test.js`. If any of those three appear, revert that file (`git checkout main -- <path>`) — modifying them is out of scope.

- [ ] **Step 4: Confirm no dependencies were added**

Run: `git diff main...HEAD -- package.json` and `git status --porcelain`

Expected: the first prints nothing (no change to `package.json`, therefore no new dependencies); the second prints nothing (clean tree, everything committed). There is no `package-lock.json` in this repo and none should have been created — if one appears, delete it, since nothing was installed.

- [ ] **Step 5: Nothing to commit**

Verification only. If Steps 1–4 all met expectations, the branch is ready for gates and branch-review. Do not push, merge, or open a PR — that is conductor authority.

---

## Self-Review

**Spec coverage.** Every spec requirement maps to a step: `subtract(a, b)` returning `a - b` and its purity → Task 1 Step 3; `module.exports = { subtract }` object literal → Task 1 Step 3; doc comment naming params and return → Task 1 Step 3; `src/math.js` path → Task 1 Step 3; `test/math.test.js` with the four integer cases via `assert.strictEqual` and the plain (non-strict) `node:assert` import style → Task 1 Step 1; no validation → Global Constraints and Task 1 Step 3; no decimal cases → Global Constraints; `npm test` green on the Node 20 floor → Task 1 Step 4 and Task 2 Step 2; both test files discovered (success criterion 2) → Task 2 Step 1; four added files, no modifications (success criterion 4) → Task 2 Step 3; zero new dependencies → Task 2 Step 4; `placeholder.test.js` and `package.json` and the workflow untouched → Global Constraints, enforced at Task 2 Step 3. Item-2 forward compatibility (success criterion 5) is structural: the object-literal export plus one shared test file means `divide` needs only these two files. Success criterion 6 (open PR, green gates) is conductor authority, deliberately outside this plan.

**Placeholder scan.** No TBD/TODO, no "add appropriate error handling", no "similar to Task N". Both file bodies appear in full as code blocks; every run command is literal with a stated expected result.

**Type consistency.** One exported identifier, `subtract`, spelled identically in the module, the export object, the test's destructured require, and the Interfaces blocks. Require path `'../src/math'` matches the created file `src/math.js`. Test count (5 = 4 + placeholder) is consistent between Task 1 Step 4 and Task 2 Step 2.
