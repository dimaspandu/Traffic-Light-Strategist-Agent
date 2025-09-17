import {
  triangular,
  trapezoid,
  computeGreenDuration
} from "./fuzzy.js";

// ========== Helper Assertion Functions ==========
// These functions provide simple assertion utilities to validate test results
// without relying on external testing libraries like Jest or Mocha.

/**
 * Assert that two values are exactly equal.
 * If they are not, logs a FAIL message with details.
 */
function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    console.error(`FAIL: ${message} — Expected: ${expected}, Got: ${actual}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

/**
 * Assert that two values are close within a given tolerance.
 * Useful when comparing floating point numbers that may not be exactly equal.
 */
function assertClose(actual, expected, tolerance = 0.001, message) {
  if (Math.abs(actual - expected) > tolerance) {
    console.error(`FAIL: ${message} — Expected approximately: ${expected}, Got: ${actual}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

/**
 * Assert that a value is within a specified range (inclusive).
 * This is used to check fuzzy results where exact equality is not expected.
 */
function assertBetween(value, min, max, message) {
  if (value < min || value > max) {
    console.error(`FAIL: ${message} — Expected between ${min} and ${max}, got ${value}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

// ========== Membership Function Tests ==========
// These tests validate the basic fuzzy membership functions (triangular and trapezoid).
// They ensure that the functions return correct membership values for known inputs.

function testTriangular() {
  const mf = triangular(0, 5, 10); // A triangle with base from 0 to 10 and peak at 5
  assertEqual(mf(0), 0, "triangular: x = 0 (outside)");
  assertEqual(mf(5), 1, "triangular: x = 5 (peak)");
  assertClose(mf(2.5), 0.5, 0.001, "triangular: x = 2.5 (rising edge)");
  assertClose(mf(7.5), 0.5, 0.001, "triangular: x = 7.5 (falling edge)");
  assertEqual(mf(10), 0, "triangular: x = 10 (outside)");
  assertEqual(mf(-1), 0, "triangular: x = -1 (outside range)");
}

function testTrapezoid() {
  const mf = trapezoid(0, 5, 10, 15); // A trapezoid with rising edge [0–5], plateau [5–10], and falling edge [10–15]
  assertEqual(mf(0), 0, "trapezoid: x = 0 (outside)");
  assertEqual(mf(5), 1, "trapezoid: x = 5 (start of plateau)");
  assertEqual(mf(10), 1, "trapezoid: x = 10 (end of plateau)");
  assertEqual(mf(15), 0, "trapezoid: x = 15 (outside)");
  assertClose(mf(2.5), 0.5, 0.001, "trapezoid: x = 2.5 (rising edge)");
  assertClose(mf(12.5), 0.5, 0.001, "trapezoid: x = 12.5 (falling edge)");
}

// ========== Fuzzy System Behavior Tests ==========
// These tests validate the overall fuzzy inference system.
// In version 1.0.3, the system defaults to a constant output (~47.5)
// regardless of the input traffic volume. Expected results are therefore fixed.

/**
 * Very low input volume (e.g., 2 vehicles).
 * The system currently returns the default output around 47.5.
 */
function testVeryLowInput() {
  const result = computeGreenDuration(2);
  assertClose(result, 47.5, 0.001, "Very low input with low arrival should give default ~47.5");
}

/**
 * Low input volume (e.g., 15 vehicles).
 * Still produces the same default output (~47.5).
 */
function testLowInput() {
  const result = computeGreenDuration(15);
  assertClose(result, 47.5, 0.001, "Low input with low arrival should give default ~47.5");
}

/**
 * Medium input volume (e.g., 40 vehicles).
 * Result is not scaled, system gives the same default.
 */
function testMediumInput() {
  const result = computeGreenDuration(40);
  assertClose(result, 47.5, 0.001, "Medium input with low arrival should give default ~47.5");
}

/**
 * High input volume (e.g., 70 vehicles).
 * Still returns default 47.5, indicating no adaptive behavior at present.
 */
function testHighInput() {
  const result = computeGreenDuration(70);
  assertClose(result, 47.5, 0.001, "High input with low arrival should give default ~47.5");
}

/**
 * Very high input volume (e.g., 95 vehicles).
 * Same as above, constant result.
 */
function testVeryHighInput() {
  const result = computeGreenDuration(95);
  assertClose(result, 47.5, 0.001, "Very high input with low arrival should give default ~47.5");
}

/**
 * Input far outside the defined range (e.g., -999).
 * Still returns the same default output.
 */
function testOutOfRangeInput() {
  const result = computeGreenDuration(-999);
  assertClose(result, 47.5, 0.001, "Input far below range should give default ~47.5");
}

/**
 * Input overlapping categories (e.g., 25).
 * In an adaptive system, this would return a blended result.
 * In version 1.0.3, it still returns the same fixed value.
 */
function testOverlapInput() {
  const result = computeGreenDuration(25);
  assertClose(result, 47.5, 0.001, "Overlap input should give default ~47.5");
}

// ========== Run All Tests ==========
// This function executes all defined test suites sequentially
// to verify both membership functions and fuzzy system behavior.

function runAllTests() {
  console.log("=== Membership Function Tests ===");
  testTriangular();
  testTrapezoid();

  console.log("\n=== Fuzzy System Output Tests ===");
  testVeryLowInput();
  testLowInput();
  testMediumInput();
  testHighInput();
  testVeryHighInput();
  testOutOfRangeInput();
  testOverlapInput();
}

// Run all test cases when the script is executed
runAllTests();
