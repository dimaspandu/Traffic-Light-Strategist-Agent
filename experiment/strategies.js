import { fuzzyDecision } from "./core/fuzzy.js";

/**
 * Runs a traffic simulation for a given strategy.
 * 
 * Each simulation progresses in discrete time steps (100 ms).
 * At each step:
 *   1. New vehicles may arrive according to a Poisson process approximation.
 *   2. A control strategy is applied to decide which directions get the green light.
 *   3. Vehicles in the green directions move forward (one vehicle per tick per direction).
 *   4. Performance statistics are collected after the warm-up period.
 *
 * The simulation ends when the virtual time reaches the configured duration.
 * Results summarize queue lengths, delays, throughput, and a derived stress index.
 */
export function runSimulation(strategy, { duration, warmup, arrivalRate }) {
  let now = 0;  // simulation clock (ms)
  let queues = { north: 0, east: 0, south: 0, west: 0 }; // queue lengths per direction
  let stats = [];       // stores time-series statistics
  let vehiclesPassed = 0; // total number of vehicles that successfully passed

  const STEP = 100; // simulation step size (ms per tick)
  while (now < duration) {
    // 1. Vehicle arrivals (modeled using probability of arrival in this time step).
    for (const dir of Object.keys(queues)) {
      // Probability of arrival is arrivalRate * STEP (converted to seconds).
      if (Math.random() < arrivalRate * STEP / 1000) {
        queues[dir]++;
      }
    }

    // 2. Apply the control strategy to decide which signals are green at this tick.
    let greenDirs = applyStrategy(strategy, now, queues);

    // 3. Allow one vehicle per green direction to pass if available.
    for (const dir of greenDirs) {
      if (queues[dir] > 0) {
        queues[dir]--;
        vehiclesPassed++;
      }
    }

    // 4. Collect statistics only after warm-up to avoid initialization bias.
    if (now > warmup) {
      const qLens = Object.values(queues);
      const avgQueue = qLens.reduce((a, b) => a + b, 0) / qLens.length;
      const maxQueue = Math.max(...qLens);
      stats.push({ time: now, avgQueue, maxQueue });
    }

    // Advance simulation time by one step.
    now += STEP;
  }

  // Summarize collected statistics into aggregate performance indicators.
  const avgQueue = mean(stats.map(s => s.avgQueue));    // average queue length
  const maxQueue = Math.max(...stats.map(s => s.maxQueue)); // maximum queue length observed
  const avgDelay = avgQueue / (arrivalRate + 1e-6);     // approximate average delay
  const stressIndex = (avgQueue / 20) + (avgDelay / 30); // combined congestion measure

  return { avgQueue, maxQueue, avgDelay, vehiclesPassed, stressIndex };
}

/**
 * Selects which directions are green based on the given strategy.
 * Strategies are defined as a combination of "mode" (intersection type)
 * and "controller" (signal control method).
 */
function applyStrategy(strategy, now, queues) {
  // If the strategy contains "+", split into mode and controller (e.g., "oneway+fixed").
  // Otherwise, assume "fourway" mode with the given controller.
  const [mode, controller] = strategy.includes("+")
    ? strategy.split("+")
    : ["fourway", strategy];

  switch (controller) {
    case "fixed":
      return fixedController(mode, now);
    case "biased":
      return biasedController(mode, now);
    case "fuzzy":
      return fuzzyController(mode, queues);
    default:
      return ["north"]; // fallback if unknown strategy
  }
}

/**
 * Fixed-time controller.
 * Switches phases in a round-robin fashion every 10 seconds (10000 ms).
 * Each mode defines how many directions are active per phase:
 * - oneway: alternates north-south vs east-west
 * - threeway: cycles among three single directions
 * - fourway: cycles among four single directions
 */
function fixedController(mode, now) {
  const phase = Math.floor(now / 10000);
  if (mode === "oneway") {
    return phase % 2 === 0 ? ["north", "south"] : ["east", "west"];
  }
  if (mode === "threeway") {
    return [["north"], ["east"], ["south"]][phase % 3];
  }
  return [["north"], ["east"], ["south"], ["west"]][phase % 4];
}

/**
 * Biased controller.
 * Similar to fixed-time but allocates more green time to favored directions.
 * - oneway: east-west direction gets more slots.
 * - threeway: rotates among east, south, and north with biased ordering.
 * - fourway: east and west directions are favored with more green phases.
 */
function biasedController(mode, now) {
  const phase = Math.floor(now / 10000);
  if (mode === "oneway") {
    // east-west receives two out of three slots
    return phase % 3 === 0 ? ["east", "west"] : ["north", "south"];
  }
  if (mode === "threeway") {
    return [["east"], ["south"], ["north"]][phase % 3];
  }
  // fourway biased: east and west directions receive more green time
  return phase % 3 === 0 ? ["east"] : phase % 3 === 1 ? ["west"] : ["north"];
}

/**
 * Fuzzy logic-based controller.
 * Uses fuzzyDecision (imported from fuzzy.js) to select the most congested direction(s).
 * Mode further determines how to interpret the chosen direction(s):
 * - oneway: maps decision to either north-south or east-west pair.
 * - threeway: selects the single direction with the highest queue length among three.
 * - fourway: directly uses the fuzzy decision output.
 */
function fuzzyController(mode, queues) {
  const chosen = fuzzyDecision(queues);

  if (mode === "oneway") {
    if (["north", "south"].includes(chosen)) return ["north", "south"];
    return ["east", "west"];
  }

  if (mode === "threeway") {
    const subset = { north: queues.north, east: queues.east, south: queues.south };
    return [Object.keys(subset).reduce((a, b) => subset[a] > subset[b] ? a : b)];
  }

  return [chosen];
}

/**
 * Utility function to compute the mean of an array.
 */
function mean(arr) {
  return arr.length === 0 ? 0 : arr.reduce((a, b) => a + b, 0) / arr.length;
}
