import {
  triangular,
  trapezoid,
  computeGreenDuration
} from "./fuzzy.js";

// ========== Helper Assertion Functions ==========
// These functions are custom assertion helpers used to validate test results
// They print PASS or FAIL messages depending on whether the actual result matches the expectation.

/**
 * Check if two values are exactly equal.
 * If not equal, print an error with the expected and actual values.
 */
function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    console.error(`FAIL: ${message} — Expected: ${expected}, Got: ${actual}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

/**
 * Check if two values are approximately equal within a tolerance.
 * Useful for floating-point comparisons where exact equality is unlikely.
 */
function assertClose(actual, expected, tolerance = 0.001, message) {
  if (Math.abs(actual - expected) > tolerance) {
    console.error(`FAIL: ${message} — Expected approximately: ${expected}, Got: ${actual}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

/**
 * Check if a value lies within a specific range [min, max].
 * Prints FAIL if the value is outside the range.
 */
function assertBetween(value, min, max, message) {
  if (value < min || value > max) {
    console.error(`FAIL: ${message} — Expected between ${min} and ${max}, got ${value}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

// ========== Membership Function Tests ==========
// These functions validate the correctness of fuzzy membership functions (triangular and trapezoid).
// They check whether the output values at key points (edges, peaks, plateaus) match expectations.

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

// ========== Fuzzy System Behavior Tests ==========
// These functions validate the fuzzy inference system (computeGreenDuration).
// Each test uses a representative input vehicle count and checks if the green light duration falls within the expected range.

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

// ========== Run All Tests ==========
// Executes all test functions sequentially and prints results to the console.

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

// Entry point: run the entire test suite
runAllTests();
