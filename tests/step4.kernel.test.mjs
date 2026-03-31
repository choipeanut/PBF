import assert from "node:assert/strict";
import { poly6, spikyGradient } from "../src/sim/KernelFunctions.js";

function testPoly6Range() {
  const h = 0.1;
  const inside = poly6(0.0025, h);
  const center = poly6(0, h);
  const outside = poly6(0.04, h);

  assert.ok(center > 0);
  assert.ok(inside > 0);
  assert.equal(outside, 0);
}

function testSpikyGradientRange() {
  const h = 0.2;
  const g0 = spikyGradient(0, 0, 0, 0, h);
  const gInside = spikyGradient(0.1, 0, 0, 0.1, h);
  const gOutside = spikyGradient(1.0, 0, 0, 1.0, h);

  assert.deepEqual(g0, [0, 0, 0]);
  assert.ok(Math.abs(gInside[0]) > 0);
  assert.equal(gOutside[0], 0);
}

function run() {
  testPoly6Range();
  testSpikyGradientRange();
  console.log("Step 4 validation passed");
}

run();
