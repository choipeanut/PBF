import assert from "node:assert/strict";
import { createSimulationConfig } from "../src/sim/SimulationConfig.js";
import { computeDebugMetrics } from "../src/debug/DebugMetrics.js";

function testMetricsComputation() {
  const config = createSimulationConfig({ particleCount: 3, restDensity: 1000 });
  const particles = {
    densities: new Float32Array([950, 1000, 1100]),
    neighborCounts: new Uint16Array([10, 12, 8])
  };

  const metrics = computeDebugMetrics(config, particles, 3.25);
  assert.equal(metrics.minDensity, 950);
  assert.equal(metrics.maxDensity, 1100);
  assert.equal(metrics.avgNeighborCount, 10);
  assert.ok(metrics.constraintError > 0);
  assert.equal(metrics.stepTimeMs, 3.25);
}

function run() {
  testMetricsComputation();
  console.log("Step 12 validation passed");
}

run();
