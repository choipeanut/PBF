import assert from "node:assert/strict";
import { createSimulationConfig } from "../src/sim/SimulationConfig.js";
import { applyBoundaryConstraints } from "../src/sim/BoundaryHandler.js";

function testClampAndDamping() {
  const config = createSimulationConfig({
    particleCount: 1,
    worldMin: [-1, 0, -1],
    worldMax: [1, 2, 1],
    boundaryDamping: 0.5
  });

  const predicted = new Float32Array([2, -0.5, 3]);
  const velocity = new Float32Array([4, -2, 1]);
  applyBoundaryConstraints(config, predicted, velocity);

  assert.equal(predicted[0], 1);
  assert.equal(predicted[1], 0);
  assert.equal(predicted[2], 1);
  assert.equal(velocity[0], -2);
  assert.equal(velocity[1], 1);
  assert.equal(velocity[2], -0.5);
}

function run() {
  testClampAndDamping();
  console.log("Step 9 validation passed");
}

run();
