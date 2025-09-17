/**
 * Fuzzy Traffic Signal Control - Version 1.0.1 (Tuned)
 *
 * Improvements from v1.0:
 * 1. Expanded input membership overlaps for smoother transitions between categories.
 * 2. Extended green light duration range (5–60 seconds) to better accommodate heavy traffic.
 * 3. Refined rule base: allows blended outputs (e.g., medium traffic may map to medium and long).
 * 4. Reduced decision threshold (0.7) so multiple directions can be selected if their scores are close.
 * 5. Expected effect: lower queue length, reduced average delay, and improved driver satisfaction compared to v1.0.
 */

// ========== Membership Functions ==========
// Membership functions define how crisp input values map to fuzzy sets.
// Triangular and trapezoidal shapes are used here.

export function triangular(a, b, c) {
  return (x) => {
    if (x <= a || x >= c) return 0;           // Outside the triangle
    if (x === b) return 1;                    // Peak value
    if (x > a && x < b) return (x - a) / (b - a); // Rising slope
    return (c - x) / (c - b);                 // Falling slope
  };
}

export function trapezoid(a, b, c, d) {
  return (x) => {
    if (x <= a || x >= d) return 0;           // Outside the trapezoid
    if (x >= b && x <= c) return 1;           // Flat top region
    if (x > a && x < b) return (x - a) / (b - a); // Rising slope
    return (d - x) / (d - c);                 // Falling slope
  };
}

// ========== Input Memberships ==========
// Vehicle count is the input variable. Fuzzy sets are defined to capture
// different traffic intensities, with overlaps for smoother transitions.

export const vehicleCountRange = { min: 0, max: 100 };

const vehicleCountMFs = {
  very_low: trapezoid(-10, 0, 8, 15),   // Very low traffic
  low: triangular(10, 20, 35),          // Low traffic
  medium: triangular(25, 45, 65),       // Medium traffic
  high: triangular(55, 75, 90),         // High traffic
  very_high: trapezoid(80, 95, 110, 130), // Extremely high traffic
};

// ========== Output Memberships ==========
// Green light duration is the output variable. Fuzzy sets define possible
// durations in seconds, from very short to very long.

const greenDurationRange = { min: 5, max: 60 };

const outputMFs = {
  very_short: trapezoid(0, 0, 5, 8),
  short: triangular(6, 12, 18),
  medium: triangular(15, 25, 35),
  long: triangular(30, 40, 50),
  very_long: trapezoid(45, 55, 60, 70),
};

// ========== Rule Base ==========
// Defines the mapping between input fuzzy sets (vehicle count)
// and output fuzzy sets (green light duration).
// Note: medium traffic maps to both medium and long durations,
// allowing smoother adjustment in borderline cases.

const rules = [
  { v: "very_low", out: "very_short" },
  { v: "low", out: "short" },
  { v: "medium", out: "medium" },
  { v: "medium", out: "long" },   // blended mapping for flexibility
  { v: "high", out: "long" },
  { v: "very_high", out: "very_long" },
];

// ========== Fuzzification ==========
// Converts a crisp vehicle count into degrees of membership
// across all fuzzy sets.

function fuzzifyInput(vehicleCount) {
  const vals = {};
  for (const k in vehicleCountMFs) {
    vals[k] = vehicleCountMFs[k](vehicleCount); // Degree of membership
  }
  return vals;
}

// ========== Rule Evaluation ==========
// Applies the fuzzy rules. For each rule, calculates the activation level.
// If multiple rules map to the same output, the maximum activation is taken.

function evaluateRules(vVals) {
  const outActivations = {};
  for (const r of rules) {
    const firing = vVals[r.v] ?? 0; // Rule firing strength
    outActivations[r.out] = Math.max(outActivations[r.out] ?? 0, firing);
  }
  return outActivations;
}

// ========== Defuzzification (Centroid) ==========
// Converts the aggregated fuzzy output into a crisp value.
// Uses the centroid method: weighted average of all possible values.

function defuzzify(aggregated, sampleStep = 0.5) {
  const yMin = greenDurationRange.min;
  const yMax = greenDurationRange.max;
  let num = 0;
  let den = 0;
  for (let y = yMin; y <= yMax; y += sampleStep) {
    let muY = 0;
    for (const out in aggregated) {
      const alpha = aggregated[out];          // Activation strength
      const val = outputMFs[out](y);          // Membership at point y
      muY = Math.max(muY, Math.min(alpha, val)); // Mamdani min-max aggregation
    }
    num += y * muY;
    den += muY;
  }
  if (den === 0) return (yMin + yMax) / 2;   // Default to midpoint if no rule fires
  return num / den;                          // Final crisp output
}

// ========== API ==========
// Public function: computes the green light duration given a vehicle count.

export function computeGreenDuration(vehicleCount) {
  const vVals = fuzzifyInput(vehicleCount);   // Step 1: fuzzification
  const aggregated = evaluateRules(vVals);    // Step 2: rule evaluation
  return defuzzify(aggregated, 0.5);          // Step 3: defuzzification
}

// ========== Multi-direction Decision ==========
// Chooses which directions should get green lights based on queue lengths.
// A threshold (0.7) is used to allow multiple directions to be selected
// if their scores are close to the maximum.

export function fuzzyDecision(queues) {
  const scores = {};
  for (const dir of Object.keys(queues)) {
    scores[dir] = computeGreenDuration(queues[dir]); // Compute score per direction
  }
  const maxScore = Math.max(...Object.values(scores));
  const threshold = 0.7; // More permissive than v1.0
  const chosen = Object.entries(scores)
    .filter(([_, val]) => val >= maxScore * threshold) // Select all near-maximum
    .map(([dir]) => dir);

  return chosen.length > 0 ? chosen : ["north"]; // Fallback if none selected
}
