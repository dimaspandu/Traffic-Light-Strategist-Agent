import fs from "fs";
import path from "path";
import { runSimulation } from "./strategies.js";
import { CONFIG } from "./config.js";

// Ensure the results folder exists before writing output.
// If the folder does not exist, create it recursively.
const resultsDir = path.join("experiment", "results");
if (!fs.existsSync(resultsDir)) {
  fs.mkdirSync(resultsDir, { recursive: true });
}

// Run a batch of simulation runs for a given strategy and load setting.
// Returns summarized statistics across all runs.
function runBatch(strategy, loadName, arrivalRate) {
  const results = [];
  // Perform repeated runs as defined in CONFIG.runs to account for randomness.
  for (let i = 0; i < CONFIG.runs; i++) {
    results.push(
      runSimulation(strategy, {
        duration: CONFIG.duration,  // total simulated time
        warmup: CONFIG.warmup,      // warm-up period to exclude initial bias
        arrivalRate,                // traffic arrival rate for this load
      })
    );
  }
  // Aggregate and summarize the results across all runs
  return summarizeResults(results, strategy, loadName);
}

// Summarize a collection of simulation results by computing
// mean, standard deviation, and 95% confidence interval for each metric.
function summarizeResults(results, strategy, loadName) {
  const metrics = Object.keys(results[0]); // use keys from the first result object
  const summary = {};

  for (const m of metrics) {
    const vals = results.map((r) => r[m]); // extract all values for this metric
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance =
      vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (vals.length - 1);
    const stdDev = Math.sqrt(variance);
    const ci95 = 1.96 * (stdDev / Math.sqrt(vals.length)); // 95% confidence interval
    summary[m] = { mean, stdDev, ci95, n: vals.length };
  }

  // Extract the base strategy and mode if present.
  // Example: "oneway+fuzzy" -> mode = "oneway", base = "fuzzy".
  const parts = strategy.split("+");
  const base = parts[parts.length - 1];
  const mode = parts.length > 1 ? parts[0] : null;

  // Return structured summary object containing metadata and aggregated metrics
  return { strategy, base, mode, load: loadName, summary };
}

// Main entry point for running all experiments.
// Iterates over all strategies and load conditions, runs batches, and saves results.
(async function main() {
  const allSummaries = [];

  // For each strategy and each traffic load level, run a batch simulation
  for (const strat of CONFIG.strategies) {
    for (const [loadName, rate] of Object.entries(CONFIG.arrivalRates)) {
      const res = runBatch(strat, loadName, rate);
      allSummaries.push(res);
      console.log(`Done: ${strat} @ ${loadName}`);
    }
  }

  // Save all summarized results into a JSON file for later analysis or visualization
  const outFile = path.join(resultsDir, "summary.json");
  fs.writeFileSync(outFile, JSON.stringify(allSummaries, null, 2));
  console.log(`Results saved to ${outFile}`);
})();
