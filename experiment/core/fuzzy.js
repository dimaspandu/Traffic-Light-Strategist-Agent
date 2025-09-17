/**
 * Fuzzy Traffic Signal Control - Version 1.0.3 (Improved)
 *
 * Improvements from v1.0.2:
 * 1. Expanded and refined rule base with additional combinations.
 * 2. Introduced rule weights to prioritize critical rules.
 * 3. Adjusted membership functions for sharper transitions.
 * 4. Adaptive threshold in multi-direction decision.
 * 5. Code cleanup and better commenting.
 */

// ========== Membership Functions ==========

// Triangular membership function
// Defines a fuzzy set shaped like a triangle with points (a, b, c).
// a = left edge, b = peak (full membership), c = right edge.
export function triangular(a, b, c) {
  return (x) => {
    if (x <= a || x >= c) return 0;           // Outside the triangle
    if (x === b) return 1;                    // Peak value
    if (x > a && x < b) return (x - a) / (b - a); // Rising slope
    return (c - x) / (c - b);                 // Falling slope
  };
}

// Trapezoidal membership function
// Defines a fuzzy set shaped like a trapezoid with points (a, b, c, d).
// b-c is the flat top (full membership), slopes from a-b and c-d.
export function trapezoid(a, b, c, d) {
  return (x) => {
    if (x <= a || x >= d) return 0;              // Outside trapezoid
    if (x >= b && x <= c) return 1;              // Plateau region
    if (x > a && x < b) return (x - a) / (b - a); // Rising slope
    return (d - x) / (d - c);                    // Falling slope
  };
}

// ========== Input Memberships (Adjusted) ==========

// Define ranges of possible input values
export const vehicleCountRange = { min: 0, max: 100 };
export const arrivalRateRange = { min: 0, max: 60 };

// Vehicle count fuzzy sets
// Very low, low, medium, high, very high traffic conditions
const vehicleCountMFs = {
  very_low: trapezoid(-10, 0, 6, 12),
  low: triangular(8, 18, 30),
  medium: triangular(25, 45, 65),
  high: triangular(55, 75, 88),
  very_high: trapezoid(80, 93, 110, 130),
};

// Arrival rate fuzzy sets (vehicles arriving per minute)
// Low, medium, and high arrival intensities
const arrivalRateMFs = {
  low: trapezoid(-5, 0, 4, 12),
  medium: triangular(10, 25, 40),
  high: trapezoid(35, 45, 60, 70),
};

// ========== Output Memberships ==========

// Output range: possible green light durations in seconds
const greenDurationRange = { min: 5, max: 90 };

// Fuzzy sets for output (green light duration categories)
const outputMFs = {
  very_short: trapezoid(0, 0, 5, 10),
  short: triangular(8, 15, 25),
  medium: triangular(20, 35, 50),
  long: triangular(45, 60, 75),
  very_long: trapezoid(70, 80, 90, 100),
};

// ========== Rule Base with Weights ==========
// Rules connect input fuzzy categories to output categories.
// Each rule has a weight (priority) to emphasize more critical conditions.
const rules = [
  { v: "very_low", ar: "low", out: "very_short", weight: 1.0 },
  { v: "very_low", ar: "medium", out: "short", weight: 0.9 },
  { v: "very_low", ar: "high", out: "medium", weight: 0.8 },

  { v: "low", ar: "low", out: "short", weight: 1.0 },
  { v: "low", ar: "medium", out: "medium", weight: 0.9 },
  { v: "low", ar: "high", out: "long", weight: 0.8 },

  { v: "medium", ar: "low", out: "medium", weight: 1.0 },
  { v: "medium", ar: "medium", out: "long", weight: 1.0 },
  { v: "medium", ar: "high", out: "very_long", weight: 1.0 },

  { v: "high", ar: "low", out: "long", weight: 1.0 },
  { v: "high", ar: "medium", out: "very_long", weight: 1.0 },
  { v: "high", ar: "high", out: "very_long", weight: 1.0 },

  { v: "very_high", ar: "low", out: "very_long", weight: 1.0 },
  { v: "very_high", ar: "medium", out: "very_long", weight: 1.0 },
  { v: "very_high", ar: "high", out: "very_long", weight: 1.0 },
];

// ========== Fuzzification ==========
// Convert crisp input values into fuzzy membership degrees
function fuzzifyInput(vehicleCount, arrivalRate) {
  const vehicleVals = {};
  for (const k in vehicleCountMFs) vehicleVals[k] = vehicleCountMFs[k](vehicleCount);
  const arrivalVals = {};
  for (const k in arrivalRateMFs) arrivalVals[k] = arrivalRateMFs[k](arrivalRate);
  return { vehicle: vehicleVals, arrival: arrivalVals };
}

// ========== Rule Evaluation with Weight ==========
// Apply fuzzy rules to input memberships and compute output activations.
// Rule strength = minimum of input memberships * rule weight.
function evaluateRules(vVals, arVals) {
  const outActivations = {};
  for (const r of rules) {
    const firingStrength = Math.min(vVals[r.v] ?? 0, arVals[r.ar] ?? 0) * r.weight;
    if (firingStrength > 0) {
      // Use max aggregation if multiple rules contribute to the same output
      outActivations[r.out] = Math.max(outActivations[r.out] ?? 0, firingStrength);
    }
  }
  return outActivations;
}

// ========== Defuzzification (Centroid) ==========
// Convert fuzzy aggregated outputs into a crisp value.
// Uses the centroid (center of gravity) method.
function defuzzify(aggregated, sampleStep = 0.5) {
  const yMin = greenDurationRange.min;
  const yMax = greenDurationRange.max;
  let numerator = 0,
    denominator = 0;
  for (let y = yMin; y <= yMax; y += sampleStep) {
    let muY = 0;
    for (const out in aggregated) {
      const alpha = aggregated[out];
      const val = outputMFs[out](y);
      muY = Math.max(muY, Math.min(alpha, val));
    }
    numerator += y * muY;
    denominator += muY;
  }
  // If no rule fired, return average duration as fallback
  return denominator === 0 ? (yMin + yMax) / 2 : numerator / denominator;
}

// ========== API ==========
// Compute the green light duration for a single intersection arm
// based on current vehicle count and arrival rate.
export function computeGreenDuration(vehicleCount, arrivalRate) {
  const { vehicle, arrival } = fuzzifyInput(vehicleCount, arrivalRate);
  const aggregated = evaluateRules(vehicle, arrival);
  return defuzzify(aggregated);
}

// ========== Multi-direction Decision with Adaptive Threshold ==========
// Decide which direction(s) should be given green light among multiple queues.
// Scores are computed for each direction, and the top candidates above a
// dynamic threshold are selected.
export function fuzzyDecision(queues) {
  const scores = {};
  for (const dir of Object.keys(queues)) {
    const { vehicle, arrival } = queues[dir]; // queues[dir] = {vehicle: x, arrival: y}
    scores[dir] = computeGreenDuration(vehicle, arrival);
  }

  const maxScore = Math.max(...Object.values(scores));
  // Adaptive threshold: stricter when demand is high
  const threshold = maxScore > 60 ? 0.85 : 0.7;

  // Select directions that meet or exceed the threshold
  const chosen = Object.entries(scores)
    .filter(([_, val]) => val >= maxScore * threshold)
    .map(([dir]) => dir);

  // Default to "north" if no direction qualifies
  return chosen.length > 0 ? chosen : ["north"];
}
