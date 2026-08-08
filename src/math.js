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
