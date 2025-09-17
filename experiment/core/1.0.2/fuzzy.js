/**
 * Fuzzy Traffic Signal Control - Version 1.0.2 (Adjusted)
 *
 * Key improvements compared to v1.0.1:
 * 1. Added Arrival Rate as a second input, improving system adaptivity to dynamic flows.
 * 2. Increased the green light duration range to 90 seconds for heavy congestion handling.
 * 3. Smoothed membership overlaps for better gradual transitions between states.
 * 4. Expanded rule base that allows blended outputs depending on both inputs.
 * 5. Multi-direction decision-making now evaluates both queue length and arrival rate per direction.
 */

// ========== Membership Functions ==========
// These are generic fuzzy membership functions used to define linguistic sets.

/**
 * Triangular membership function
 * a = left base, b = peak, c = right base
 * Returns a value in [0,1] that represents the degree of membership.
 */
export function triangular(a, b, c) {
  return (x) => {
    if (x <= a || x >= c) return 0;      // outside the triangle
    if (x === b) return 1;               // peak of the triangle
    if (x > a && x < b) return (x - a) / (b - a);  // rising edge
    return (c - x) / (c - b);            // falling edge
  };
}

/**
 * Trapezoid membership function
 * a = left start, b = left plateau, c = right plateau, d = right end
 * Returns a value in [0,1] that represents the degree of membership.
 */
export function trapezoid(a, b, c, d) {
  return (x) => {
    if (x <= a || x >= d) return 0;      // outside the trapezoid
    if (x >= b && x <= c) return 1;      // plateau region
    if (x > a && x < b) return (x - a) / (b - a);  // rising slope
    return (d - x) / (d - c);            // falling slope
  };
}

// ========== Input Memberships ==========
// Two fuzzy input variables: vehicle count (queue length) and arrival rate (vehicles per minute).

export const vehicleCountRange = { min: 0, max: 100 };
export const arrivalRateRange = { min: 0, max: 60 };

const vehicleCountMFs = {
  very_low: trapezoid(-10, 0, 8, 15),
  low: triangular(10, 20, 35),
  medium: triangular(25, 45, 65),
  high: triangular(55, 75, 90),
  very_high: trapezoid(80, 95, 110, 130),
};

const arrivalRateMFs = {
  low: trapezoid(-5, 0, 5, 15),
  medium: triangular(10, 25, 40),
  high: trapezoid(35, 45, 60, 70),
};

// ========== Output Memberships ==========
// One fuzzy output variable: green light duration (in seconds).

const greenDurationRange = { min: 5, max: 90 };
const outputMFs = {
  very_short: trapezoid(0, 0, 5, 10),
  short: triangular(8, 15, 25),
  medium: triangular(20, 35, 50),
  long: triangular(45, 60, 75),
  very_long: trapezoid(70, 80, 90, 100),
};

// ========== Rule Base ==========
// Defines how vehicle count (v) and arrival rate (ar) map to green duration outputs.
// Each rule fires with strength = min(vehicle membership, arrival rate membership).

const rules = [
  { v: "very_low", ar: "low", out: "very_short" },
  { v: "low", ar: "low", out: "short" },
  { v: "medium", ar: "low", out: "medium" },
  { v: "medium", ar: "medium", out: "medium" },
  { v: "medium", ar: "high", out: "long" },
  { v: "high", ar: "medium", out: "long" },
  { v: "high", ar: "high", out: "very_long" },
  { v: "very_high", ar: "medium", out: "very_long" },
  { v: "very_high", ar: "high", out: "very_long" },
];

// ========== Fuzzification ==========
// Converts crisp numerical inputs into fuzzy membership values for each set.

function fuzzifyInput(vehicleCount, arrivalRate) {
  const vals = {};
  for (const k in vehicleCountMFs) vals[k] = vehicleCountMFs[k](vehicleCount);
  const arVals = {};
  for (const k in arrivalRateMFs) arVals[k] = arrivalRateMFs[k](arrivalRate);
  return { vehicle: vals, arrival: arVals };
}

// ========== Rule Evaluation ==========
// Applies the fuzzy rule base and calculates output activations.
// Uses "max-min" inference: firing strength = min(vehicle, arrival).

function evaluateRules(vVals, arVals) {
  const outActivations = {};
  for (const r of rules) {
    const firing = Math.min(vVals[r.v] ?? 0, arVals[r.ar] ?? 0);
    outActivations[r.out] = Math.max(outActivations[r.out] ?? 0, firing);
  }
  return outActivations;
}

// ========== Defuzzification (Centroid) ==========
// Converts aggregated fuzzy outputs into a crisp duration using the centroid method.
// Uses discrete sampling over the output range.

function defuzzify(aggregated, sampleStep = 0.5) {
  const yMin = greenDurationRange.min;
  const yMax = greenDurationRange.max;
  let num = 0, den = 0;
  for (let y = yMin; y <= yMax; y += sampleStep) {
    let muY = 0;
    for (const out in aggregated) {
      const alpha = aggregated[out];     // firing strength of the rule
      const val = outputMFs[out](y);     // membership value at y
      muY = Math.max(muY, Math.min(alpha, val)); // clipped membership
    }
    num += y * muY;
    den += muY;
  }
  return den === 0 ? (yMin + yMax) / 2 : num / den;
}

// ========== API ==========
// Computes green duration given vehicle count and arrival rate.

export function computeGreenDuration(vehicleCount, arrivalRate) {
  const { vehicle, arrival } = fuzzifyInput(vehicleCount, arrivalRate);
  const aggregated = evaluateRules(vehicle, arrival);
  return defuzzify(aggregated, 0.5);
}

// ========== Multi-direction Decision ==========
// Determines which directions get green light.
// Each direction provides its own queue {vehicle, arrival}.
// A direction is chosen if its score >= 70% of the best score.

export function fuzzyDecision(queues) {
  const scores = {};
  for (const dir of Object.keys(queues)) {
    const { vehicle, arrival } = queues[dir]; // queues[dir] = {vehicle: x, arrival: y}
    scores[dir] = computeGreenDuration(vehicle, arrival);
  }
  const maxScore = Math.max(...Object.values(scores));
  const threshold = 0.7;
  const chosen = Object.entries(scores)
    .filter(([_, val]) => val >= maxScore * threshold)
    .map(([dir]) => dir);
  return chosen.length > 0 ? chosen : ["north"]; // default fallback
}
