import assert from "node:assert/strict";
import { SimulationApp } from "../src/app/SimulationApp.js";

function isFiniteArray(arr) {
  for (let i = 0; i < arr.length; i += 1) {
    if (!Number.isFinite(arr[i])) {
      return false;
    }
  }
  return true;
}

function testSolverStabilityAndBoundary() {
  const app = new SimulationApp({
    particleCount: 512,
    smoothingRadius: 0.12,
    solverIterations: 4,
    dt: 1 / 120,
    spawnMin: [-0.6, 0.3, -0.6],
    spawnMax: [0.6, 1.4, 0.6]
  });

  for (let s = 0; s < 20; s += 1) {
    app.step();
  }

  const { particles, config } = app;
  assert.ok(isFiniteArray(particles.positions), "positions contain non-finite values");
  assert.ok(isFiniteArray(particles.velocities), "velocities contain non-finite values");
  assert.ok(isFiniteArray(particles.densities), "densities contain non-finite values");
  assert.ok(isFiniteArray(particles.lambdas), "lambdas contain non-finite values");

  const eps = 1e-5;
  for (let i = 0; i < particles.count; i += 1) {
    const base = i * 3;
    const x = particles.positions[base];
    const y = particles.positions[base + 1];
    const z = particles.positions[base + 2];

    assert.ok(x >= config.worldMin[0] - eps && x <= config.worldMax[0] + eps);
    assert.ok(y >= config.worldMin[1] - eps && y <= config.worldMax[1] + eps);
    assert.ok(z >= config.worldMin[2] - eps && z <= config.worldMax[2] + eps);

    const speed = Math.hypot(
      particles.velocities[base],
      particles.velocities[base + 1],
      particles.velocities[base + 2]
    );
    assert.ok(speed <= config.maxSpeed + 1e-5);
  }
}

function run() {
  testSolverStabilityAndBoundary();
  console.log("Step 5~10 validation passed");
}

run();
