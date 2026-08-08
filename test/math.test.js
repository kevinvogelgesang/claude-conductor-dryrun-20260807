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
