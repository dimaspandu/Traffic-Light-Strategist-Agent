/**
 * Fuzzy Traffic Signal Control - Version 1.0.0
 *
 * This module defines a fuzzy logic controller that determines
 * the duration of green lights at an intersection based on the
 * number of vehicles waiting. It also provides a decision
 * function to select which direction should get the green phase.
 */

// ========== Membership Functions ==========

// Triangular membership function: defines a fuzzy set with a triangular shape
export function triangular(a, b, c) {
  return (x) => {
    if (x <= a || x >= c) return 0;            // Completely outside the triangle
    if (x === b) return 1;                     // Peak (full membership at center)
    if (x > a && x < b) return (x - a) / (b - a); // Rising slope
    return (c - x) / (c - b);                  // Falling slope
  };
}

// Trapezoidal membership function: defines a fuzzy set with a trapezoidal shape
export function trapezoid(a, b, c, d) {
  return (x) => {
    if (x <= a || x >= d) return 0;            // Outside the trapezoid
    if (x >= b && x <= c) return 1;            // Flat top (full membership)
    if (x > a && x < b) return (x - a) / (b - a); // Rising slope
    return (d - x) / (d - c);                  // Falling slope
  };
}

// ========== Input Memberships ==========

// Vehicle count input range
export const vehicleCountRange = { min: 0, max: 100 };

// Fuzzy sets for vehicle count
// Each set defines how "low", "medium", or "high" the queue length is
const vehicleCountMFs = {
  very_low: trapezoid(-10, 0, 5, 10),
  low: triangular(8, 15, 25),
  medium: triangular(20, 40, 60),
  high: triangular(50, 70, 85),
  very_high: trapezoid(80, 90, 100, 120),
};

// ========== Output Memberships ==========

// Green light duration output range (in seconds)
const greenDurationRange = { min: 5, max: 30 };

// Fuzzy sets for green light duration
// These sets define linguistic values for how long a green light should last
const outputMFs = {
  very_short: trapezoid(0, 0, 4, 6),
  short: triangular(5, 10, 15),
  medium: triangular(12, 18, 24),
  long: triangular(20, 25, 30),
  very_long: trapezoid(28, 30, 35, 40),
};

// ========== Rule Base ==========

// Rule base that maps input fuzzy sets (vehicle count)
// to output fuzzy sets (green light duration)
const rules = [
  { v: "very_low", out: "very_short" },
  { v: "low", out: "short" },
  { v: "medium", out: "medium" },
  { v: "high", out: "long" },
  { v: "very_high", out: "very_long" },
];

// ========== Fuzzification ==========

// Convert a crisp vehicle count into fuzzy values (degrees of membership)
function fuzzifyInput(vehicleCount) {
  const vals = {};
  for (const k in vehicleCountMFs) {
    vals[k] = vehicleCountMFs[k](vehicleCount); // Compute membership degree for each fuzzy set
  }
  return vals;
}

// ========== Rule Evaluation ==========

// Apply the fuzzy rules to the fuzzified input
function evaluateRules(vVals) {
  const outActivations = {};
  for (const r of rules) {
    const firing = vVals[r.v] ?? 0; // Rule strength (firing level)
    // Combine rules that map to the same output set using max (Mamdani inference)
    outActivations[r.out] = Math.max(outActivations[r.out] ?? 0, firing);
  }
  return outActivations;
}

// ========== Defuzzification (Centroid) ==========

// Convert fuzzy output values into a crisp number using centroid method
function defuzzify(aggregated, sampleStep = 0.5) {
  const yMin = greenDurationRange.min;
  const yMax = greenDurationRange.max;
  let num = 0; // Numerator for weighted average
  let den = 0; // Denominator (sum of membership strengths)

  // Iterate over the output universe of discourse
  for (let y = yMin; y <= yMax; y += sampleStep) {
    let muY = 0; // Degree of membership for current y
    for (const out in aggregated) {
      const alpha = aggregated[out];          // Rule firing strength
      const val = outputMFs[out](y);          // Membership value at y
      // Mamdani implication: min(alpha, val)
      // Aggregation: max across rules
      muY = Math.max(muY, Math.min(alpha, val));
    }
    num += y * muY;
    den += muY;
  }

  // If no rules fired, return midpoint as default
  if (den === 0) return (yMin + yMax) / 2;

  // Weighted average (center of gravity)
  return num / den;
}

// ========== API ==========

// Main function to compute green light duration based on vehicle count
export function computeGreenDuration(vehicleCount) {
  const vVals = fuzzifyInput(vehicleCount);   // Step 1: fuzzify input
  const aggregated = evaluateRules(vVals);    // Step 2: evaluate rules
  const duration = defuzzify(aggregated, 0.5);// Step 3: defuzzify
  return duration;                            // Final crisp output (seconds)
}

// ========== Multi-direction Decision ==========

// Decide which directions should be green based on queue lengths
export function fuzzyDecision(queues) {
  // 1. Compute green duration score for each direction
  const scores = {};
  for (const dir of Object.keys(queues)) {
    scores[dir] = computeGreenDuration(queues[dir]);
  }

  // 2. Pick direction(s) with the highest score
  const maxScore = Math.max(...Object.values(scores));
  const threshold = 0.8; // Allow near-ties: any score ≥ 80% of max is also chosen
  const chosen = Object.entries(scores)
    .filter(([_, val]) => val >= maxScore * threshold)
    .map(([dir]) => dir);

  // 3. Return chosen directions, or fallback to "north" if none
  return chosen.length > 0 ? chosen : ["north"];
}
