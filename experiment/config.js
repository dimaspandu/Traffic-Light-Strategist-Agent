// Global configuration object used for traffic simulation experiments.
// This object defines the duration of each run, warm-up time,
// number of repetitions, arrival rates of vehicles, and the set of
// traffic signal control strategies to be evaluated.

export const CONFIG = {
  // Total virtual simulation time per run (in milliseconds).
  // Here, 30 minutes is represented as 30 * 60 * 1000 = 1,800,000 ms.
  duration: 30 * 60 * 1000,  

  // Warm-up period (in milliseconds).
  // During this time, the system stabilizes before measurements are collected.
  // Here, 5 minutes = 300,000 ms.
  warmup: 5 * 60 * 1000,     

  // Number of independent runs to execute for each scenario-load combination.
  // Running multiple iterations allows averaging results to reduce randomness.
  runs: 50,                  

  // Vehicle arrival rates for different traffic demand levels.
  // Units: vehicles per second (veh/s).
  arrivalRates: {
    low: 5 / 60,     // Low load: approximately 5 vehicles per minute ≈ 0.083 veh/s
    medium: 15 / 60, // Medium load: approximately 15 vehicles per minute ≈ 0.25 veh/s
    high: 30 / 60    // High load: approximately 30 vehicles per minute ≈ 0.5 veh/s
  },

  // Set of traffic signal control strategies to be tested.
  // These include base strategies, as well as their variants
  // applied to one-way and three-way intersection designs.
  strategies: [
    // Base strategies (applied without directional constraints)
    "fixed",    // Fixed-time control with constant cycle
    "biased",   // Biased allocation favoring heavier traffic directions
    "fuzzy",    // Fuzzy logic-based adaptive control

    // One-way variants (restricting flow to one dominant direction)
    "oneway+fixed",
    "oneway+biased",
    "oneway+fuzzy",

    // Three-way variants (simulating T-junction or similar intersections)
    "threeway+fixed",
    "threeway+biased",
    "threeway+fuzzy"
  ]
};
