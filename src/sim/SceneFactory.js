import { setXYZ } from "../util/vec3.js";

function axisCountFromExtent(minV, maxV, spacing) {
  const extent = maxV - minV;
  return Math.max(1, Math.floor(extent / spacing) + 1);
}

export function initializeBoxSpawn(config, particleState) {
  let spacing = config.smoothingRadius * config.spawnSpacingFactor;
  let nx = 1;
  let ny = 1;
  let nz = 1;
  let capacity = 0;

  while (true) {
    nx = axisCountFromExtent(config.spawnMin[0], config.spawnMax[0], spacing);
    ny = axisCountFromExtent(config.spawnMin[1], config.spawnMax[1], spacing);
    nz = axisCountFromExtent(config.spawnMin[2], config.spawnMax[2], spacing);
    capacity = nx * ny * nz;

    if (capacity >= config.particleCount) {
      break;
    }

    spacing *= 0.9;
    if (spacing < config.smoothingRadius * 0.35) {
      throw new Error(
        `Spawn volume too small: capacity ${capacity} for particleCount ${config.particleCount}. ` +
        "Increase spawn volume or decrease particleCount."
      );
    }
  }

  const stepX = nx === 1 ? 0 : (config.spawnMax[0] - config.spawnMin[0]) / (nx - 1);
  const stepY = ny === 1 ? 0 : (config.spawnMax[1] - config.spawnMin[1]) / (ny - 1);
  const stepZ = nz === 1 ? 0 : (config.spawnMax[2] - config.spawnMin[2]) / (nz - 1);

  let index = 0;
  for (let iy = 0; iy < ny && index < config.particleCount; iy += 1) {
    const y = config.spawnMin[1] + iy * stepY;

    for (let iz = 0; iz < nz && index < config.particleCount; iz += 1) {
      const z = config.spawnMin[2] + iz * stepZ;

      for (let ix = 0; ix < nx && index < config.particleCount; ix += 1) {
        const x = config.spawnMin[0] + ix * stepX;

        setXYZ(particleState.positions, index, x, y, z);
        setXYZ(particleState.predictedPositions, index, x, y, z);
        index += 1;
      }
    }
  }

  particleState.resetVelocities();
  particleState.clearPerStepBuffers();
}
