import assert from "node:assert/strict";
import { createSimulationConfig } from "../src/sim/SimulationConfig.js";
import { ParticleState } from "../src/sim/ParticleState.js";
import { initializeBoxSpawn } from "../src/sim/SceneFactory.js";

function testConfigValidation() {
  const config = createSimulationConfig({ particleCount: 256, dt: 1 / 60 });
  assert.equal(config.particleCount, 256);
  assert.equal(config.dt, 1 / 60);
}

function testParticleBuffers() {
  const particles = new ParticleState(64);
  assert.equal(particles.positions.length, 64 * 3);
  assert.equal(particles.predictedPositions.length, 64 * 3);
  assert.equal(particles.velocities.length, 64 * 3);
  assert.equal(particles.lambdas.length, 64);
  assert.equal(particles.densities.length, 64);
}

function testSpawnInitializationWithinBounds() {
  const config = createSimulationConfig({
    particleCount: 128,
    smoothingRadius: 0.2,
    spawnMin: [-0.5, 0.2, -0.5],
    spawnMax: [0.5, 0.8, 0.5]
  });
  const particles = new ParticleState(config.particleCount);
  initializeBoxSpawn(config, particles);
  const eps = 1e-5;

  for (let i = 0; i < config.particleCount; i += 1) {
    const base = i * 3;
    const x = particles.positions[base];
    const y = particles.positions[base + 1];
    const z = particles.positions[base + 2];
    assert.ok(x >= config.spawnMin[0] - eps && x <= config.spawnMax[0] + eps);
    assert.ok(y >= config.spawnMin[1] - eps && y <= config.spawnMax[1] + eps);
    assert.ok(z >= config.spawnMin[2] - eps && z <= config.spawnMax[2] + eps);
  }
}

function run() {
  testConfigValidation();
  testParticleBuffers();
  testSpawnInitializationWithinBounds();
  console.log("Step 2 validation passed");
}

run();
