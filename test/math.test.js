const { test } = require('node:test');
const assert = require('node:assert');
const { subtract, divide } = require('../src/math');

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
