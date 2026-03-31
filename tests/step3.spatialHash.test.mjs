import assert from "node:assert/strict";
import { SpatialHash } from "../src/sim/SpatialHash.js";

function setParticle(positions, i, x, y, z) {
  const base = i * 3;
  positions[base] = x;
  positions[base + 1] = y;
  positions[base + 2] = z;
}

function testNeighborSearch() {
  const count = 5;
  const positions = new Float32Array(count * 3);
  setParticle(positions, 0, 0.00, 0.00, 0.00);
  setParticle(positions, 1, 0.05, 0.00, 0.00);
  setParticle(positions, 2, 0.18, 0.00, 0.00);
  setParticle(positions, 3, 1.00, 0.00, 0.00);
  setParticle(positions, 4, 0.00, 1.00, 0.00);

  const neighbors = Array.from({ length: count }, () => []);
  const neighborCounts = new Uint16Array(count);
  const hash = new SpatialHash(0.1);
  hash.build(positions, count);
  hash.computeNeighbors(positions, count, 0.11, neighbors, neighborCounts);

  assert.deepEqual(neighbors[0].sort((a, b) => a - b), [1]);
  assert.deepEqual(neighbors[1].sort((a, b) => a - b), [0]);
  assert.deepEqual(neighbors[2], []);
  assert.deepEqual(neighbors[3], []);
  assert.deepEqual(neighbors[4], []);
}

function run() {
  testNeighborSearch();
  console.log("Step 3 validation passed");
}

run();
