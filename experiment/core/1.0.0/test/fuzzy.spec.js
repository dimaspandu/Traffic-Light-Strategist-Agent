import {
  triangular,
  trapezoid,
  computeGreenDuration
} from "../fuzzy.js";

// ================================================
// Helper Assertion Functions
// These are custom assertion utilities to check if
// fuzzy logic outputs match the expected behavior.
// They log PASS or FAIL messages to the console.
// ================================================

// Check for exact equality between two values
function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    console.error(`FAIL: ${message} — Expected: ${expected}, Got: ${actual}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

// Check for approximate equality within a given tolerance
// Useful for floating-point comparisons where exact match is unlikely
function assertClose(actual, expected, tolerance = 0.001, message) {
  if (Math.abs(actual - expected) > tolerance) {
    console.error(`FAIL: ${message} — Expected approximately: ${expected}, Got: ${actual}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

// Check if a value lies within a given numeric range
function assertBetween(value, min, max, message) {
  if (value < min || value > max) {
    console.error(`FAIL: ${message} — Expected between ${min} and ${max}, got ${value}`);
  } else {
    console.log(`PASS: ${message}`);
  }
}

// ================================================
// Membership Function Tests
// These functions test whether the triangular and
// trapezoidal membership functions are implemented
// correctly according to fuzzy logic definitions.
// ================================================

function testTriangular() {
  // Create a triangular function with parameters (a=0, b=5, c=10)
  const mf = triangular(0, 5, 10);

  // Test boundary and key points of the triangular function
  assertEqual(mf(0), 0, "triangular: x = 0 (outside)");            // outside left
  assertEqual(mf(5), 1, "triangular: x = 5 (peak)");               // peak
  assertClose(mf(2.5), 0.5, 0.001, "triangular: x = 2.5 (rising edge)");  // middle of rising slope
  assertClose(mf(7.5), 0.5, 0.001, "triangular: x = 7.5 (falling edge)"); // middle of falling slope
  assertEqual(mf(10), 0, "triangular: x = 10 (outside)");          // outside right
  assertEqual(mf(-1), 0, "triangular: x = -1 (outside range)");    // far left outside
}

function testTrapezoid() {
  // Create a trapezoidal function with parameters (a=0, b=5, c=10, d=15)
  const mf = trapezoid(0, 5, 10, 15);

  // Test boundary and key points of the trapezoidal function
  assertEqual(mf(0), 0, "trapezoid: x = 0 (outside)");                // outside left
  assertEqual(mf(5), 1, "trapezoid: x = 5 (start of plateau)");       // start plateau
  assertEqual(mf(10), 1, "trapezoid: x = 10 (end of plateau)");       // end plateau
  assertEqual(mf(15), 0, "trapezoid: x = 15 (outside)");              // outside right
  assertClose(mf(2.5), 0.5, 0.001, "trapezoid: x = 2.5 (rising edge)"); // rising slope
  assertClose(mf(12.5), 0.5, 0.001, "trapezoid: x = 12.5 (falling edge)"); // falling slope
}

// ================================================
// Fuzzy System Behavior Tests
// These functions test the computeGreenDuration()
// function to ensure that given vehicle counts
// produce green light durations consistent with
// fuzzy logic rules and expectations.
// ================================================

function testVeryLowInput() {
  const result = computeGreenDuration(2);
  // Very few vehicles → very short green time
  assertBetween(result, 5, 8, "Very low input should produce very short duration");
}

function testLowInput() {
  const result = computeGreenDuration(15);
  // Low vehicle count → short green time
  assertBetween(result, 5, 15, "Low input should produce short duration");
}

function testMediumInput() {
  const result = computeGreenDuration(40);
  // Medium traffic → medium green time
  assertBetween(result, 12, 24, "Medium input should produce medium duration");
}

function testHighInput() {
  const result = computeGreenDuration(70);
  // High traffic → long green time
  assertBetween(result, 20, 30, "High input should produce long duration");
}

function testVeryHighInput() {
  const result = computeGreenDuration(95);
  // Very high traffic → very long green time
  assertBetween(result, 28, 35, "Very high input should produce very long duration");
}

function testOutOfRangeInput() {
  const result = computeGreenDuration(-999);
  // Extremely low input (far below range) → fallback to average duration
  assertClose(result, 17.5, 0.1, "Input far below defined range should return average duration");
}

function testOverlapInput() {
  const result = computeGreenDuration(25); 
  // Input overlaps "low" and "medium" → blended fuzzy output
  assertBetween(result, 10, 20, "Input overlapping two categories should return blended output");
}

// ================================================
// Run All Tests
// Executes all test functions and prints results
// to the console. Membership functions are tested
// first, followed by the fuzzy system outputs.
// ================================================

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
