import {
  triangular,
  trapezoid,
  computeGreenDuration
} from "./fuzzy.js";

/**
 * ========== Helper Assertion Functions ==========
 * These functions are used to validate expected behavior in the tests.
 * They provide feedback in the console with "PASS" or "FAIL" messages.
 */

// Checks strict equality between two values
function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    console.error(`FAIL: ${message} — Expected: ${expected}, Got: ${actual}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

// Checks that two floating-point values are close within a tolerance
function assertClose(actual, expected, tolerance = 0.001, message) {
  if (Math.abs(actual - expected) > tolerance) {
    console.error(`FAIL: ${message} — Expected approximately: ${expected}, Got: ${actual}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

// Checks that a value lies between a specified minimum and maximum
function assertBetween(value, min, max, message) {
  if (value < min || value > max) {
    console.error(`FAIL: ${message} — Expected between ${min} and ${max}, got ${value}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

/**
 * ========== Membership Function Tests ==========
 * These tests verify the correctness of basic fuzzy membership functions:
 * - Triangular function
 * - Trapezoid function
 * Each test checks edge cases, center points, and slopes.
 */

function testTriangular() {
  const mf = triangular(0, 5, 10);
  assertEqual(mf(0), 0, "triangular: x = 0 (outside)");
  assertEqual(mf(5), 1, "triangular: x = 5 (peak)");
  assertClose(mf(2.5), 0.5, 0.001, "triangular: x = 2.5 (rising edge)");
  assertClose(mf(7.5), 0.5, 0.001, "triangular: x = 7.5 (falling edge)");
  assertEqual(mf(10), 0, "triangular: x = 10 (outside)");
  assertEqual(mf(-1), 0, "triangular: x = -1 (outside range)");
}

function testTrapezoid() {
  const mf = trapezoid(0, 5, 10, 15);
  assertEqual(mf(0), 0, "trapezoid: x = 0 (outside)");
  assertEqual(mf(5), 1, "trapezoid: x = 5 (start of plateau)");
  assertEqual(mf(10), 1, "trapezoid: x = 10 (end of plateau)");
  assertEqual(mf(15), 0, "trapezoid: x = 15 (outside)");
  assertClose(mf(2.5), 0.5, 0.001, "trapezoid: x = 2.5 (rising edge)");
  assertClose(mf(12.5), 0.5, 0.001, "trapezoid: x = 12.5 (falling edge)");
}

/**
 * ========== Fuzzy System Behavior Tests ==========
 * These tests check the output of the fuzzy logic controller under different conditions.
 * The system should output a green light duration that matches intuitive expectations:
 * - Very low traffic → very short green
 * - Low traffic → short green
 * - Medium traffic → medium green
 * - High traffic → long green
 * - Very high traffic → very long green
 * - Out-of-range inputs → default to average duration
 * - Overlapping membership regions → blended outputs
 */

function testVeryLowInput() {
  const result = computeGreenDuration(2);
  assertBetween(result, 5, 8, "Very low input should produce very short duration");
}

function testLowInput() {
  const result = computeGreenDuration(15);
  assertBetween(result, 5, 15, "Low input should produce short duration");
}

function testMediumInput() {
  const result = computeGreenDuration(40);
  assertBetween(result, 30, 35, "Medium input should produce medium duration (v1.0.1)");
}

function testHighInput() {
  const result = computeGreenDuration(70);
  assertBetween(result, 38, 42, "High input should produce long duration (v1.0.1)");
}

function testVeryHighInput() {
  const result = computeGreenDuration(95);
  assertBetween(result, 50, 55, "Very high input should produce very long duration (v1.0.1)");
}

function testOutOfRangeInput() {
  const result = computeGreenDuration(-999);
  assertBetween(result, 30, 35, "Input far below defined range should return average duration (v1.0.1)");
}

function testOverlapInput() {
  const result = computeGreenDuration(25); // Overlaps between "low" and "medium"
  assertBetween(result, 10, 20, "Input overlapping two categories should return blended output");
}

/**
 * ========== Run All Tests ==========
 * This function executes all the test cases in sequence and logs results.
 */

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

// Execute the full test suite
runAllTests();
