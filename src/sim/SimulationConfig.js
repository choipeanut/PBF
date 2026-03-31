const DEFAULT_CONFIG = {
  dt: 1 / 120,
  substeps: 2,
  gravity: [0, -9.81, 0],
  solverIterations: 6,
  particleCount: 2000,
  particleMass: 0.008,
  restDensity: 20.0,
  autoRestDensity: true,
  smoothingRadius: 0.11,
  lambdaEpsilon: 100.0,
  velocityDamping: 0.9995,
  velocitySmoothing: 0.15,
  maxSpeed: 30.0,
  maxPositionDelta: 0.002,
  deltaRelaxation: 0.2,
  xsphViscosity: 0.03,
  compressionOnlyConstraint: true,
  minConstraintNeighbors: 4,
  lambdaMin: -80.0,
  lambdaMax: 0.0,
  floorStickHeight: 0.02,
  floorStickSpeed: 0.18,
  scorrK: 0.0,
  scorrN: 4,
  scorrQ: 0.3,
  spawnSpacingFactor: 0.6,
  boundaryDamping: 0.05,
  gpuStiffness: 45.0,
  gpuViscosity: 0.04,
  gpuReadbackEverySteps: 1,
  gpuWorkgroupSize: 64,
  gpuParticleCount: 12000,
  interactionRadiusPx: 120.0,
  interactionStrength: 0.018,
  worldMin: [-1.0, 0.0, -1.0],
  worldMax: [1.0, 2.0, 1.0],
  spawnMin: [-0.45, 1.05, -0.45],
  spawnMax: [0.45, 1.75, 0.45]
};

function cloneVec3(vec) {
  return [vec[0], vec[1], vec[2]];
}

function assertPositive(name, value) {
  if (!(value > 0)) {
    throw new Error(`${name} must be > 0, received ${value}`);
  }
}

function assertRange(name, value, minInclusive, maxInclusive) {
  if (value < minInclusive || value > maxInclusive) {
    throw new Error(
      `${name} must be in [${minInclusive}, ${maxInclusive}], received ${value}`
    );
  }
}

function assertPositiveInteger(name, value) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer, received ${value}`);
  }
}

function assertVec3Range(name, minVec, maxVec) {
  for (let i = 0; i < 3; i += 1) {
    if (!(minVec[i] < maxVec[i])) {
      throw new Error(`${name}[${i}] min must be < max, received ${minVec[i]} >= ${maxVec[i]}`);
    }
  }
}

export function createSimulationConfig(overrides = {}) {
  const merged = {
    ...DEFAULT_CONFIG,
    ...overrides
  };

  const config = {
    ...merged,
    gravity: cloneVec3(merged.gravity),
    worldMin: cloneVec3(merged.worldMin),
    worldMax: cloneVec3(merged.worldMax),
    spawnMin: cloneVec3(merged.spawnMin),
    spawnMax: cloneVec3(merged.spawnMax)
  };

  assertPositive("dt", config.dt);
  assertPositiveInteger("substeps", config.substeps);
  assertPositiveInteger("solverIterations", config.solverIterations);
  assertPositiveInteger("particleCount", config.particleCount);
  assertPositive("particleMass", config.particleMass);
  assertPositive("restDensity", config.restDensity);
  assertPositive("smoothingRadius", config.smoothingRadius);
  assertPositive("lambdaEpsilon", config.lambdaEpsilon);
  assertRange("boundaryDamping", config.boundaryDamping, 0, 1);
  assertRange("velocityDamping", config.velocityDamping, 0, 1);
  assertRange("velocitySmoothing", config.velocitySmoothing, 0, 1);
  assertPositive("maxSpeed", config.maxSpeed);
  assertPositive("maxPositionDelta", config.maxPositionDelta);
  assertRange("deltaRelaxation", config.deltaRelaxation, 0, 1);
  assertRange("xsphViscosity", config.xsphViscosity, 0, 1);
  assertPositiveInteger("minConstraintNeighbors", config.minConstraintNeighbors);
  assertPositive("floorStickHeight", config.floorStickHeight);
  assertPositive("floorStickSpeed", config.floorStickSpeed);
  if (config.lambdaMin > config.lambdaMax) {
    throw new Error(`lambdaMin must be <= lambdaMax, received ${config.lambdaMin} > ${config.lambdaMax}`);
  }
  assertRange("scorrK", config.scorrK, 0, 1);
  assertPositiveInteger("scorrN", config.scorrN);
  assertRange("scorrQ", config.scorrQ, 0.01, 1.0);
  assertPositive("spawnSpacingFactor", config.spawnSpacingFactor);
  assertPositive("gpuStiffness", config.gpuStiffness);
  assertPositive("gpuViscosity", config.gpuViscosity);
  assertPositiveInteger("gpuReadbackEverySteps", config.gpuReadbackEverySteps);
  assertPositiveInteger("gpuWorkgroupSize", config.gpuWorkgroupSize);
  assertPositiveInteger("gpuParticleCount", config.gpuParticleCount);
  assertPositive("interactionRadiusPx", config.interactionRadiusPx);
  assertPositive("interactionStrength", config.interactionStrength);
  assertVec3Range("world", config.worldMin, config.worldMax);
  assertVec3Range("spawn", config.spawnMin, config.spawnMax);

  return Object.freeze(config);
}

export { DEFAULT_CONFIG };
