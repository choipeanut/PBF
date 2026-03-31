function clampWithOptionalDamping(position, velocity, minV, maxV, damping) {
  let p = position;
  let v = velocity;

  if (p < minV) {
    p = minV;
    if (v < 0) {
      v = -v * damping;
    }
  } else if (p > maxV) {
    p = maxV;
    if (v > 0) {
      v = -v * damping;
    }
  }

  return [p, v];
}

export function applyBoundaryConstraints(config, predictedPositions, velocities = null) {
  const damping = config.boundaryDamping;
  const count = predictedPositions.length / 3;

  for (let i = 0; i < count; i += 1) {
    const base = i * 3;
    let vx = 0;
    let vy = 0;
    let vz = 0;

    if (velocities) {
      vx = velocities[base];
      vy = velocities[base + 1];
      vz = velocities[base + 2];
    }

    let x = predictedPositions[base];
    let y = predictedPositions[base + 1];
    let z = predictedPositions[base + 2];

    [x, vx] = clampWithOptionalDamping(x, vx, config.worldMin[0], config.worldMax[0], damping);
    [y, vy] = clampWithOptionalDamping(y, vy, config.worldMin[1], config.worldMax[1], damping);
    [z, vz] = clampWithOptionalDamping(z, vz, config.worldMin[2], config.worldMax[2], damping);

    predictedPositions[base] = x;
    predictedPositions[base + 1] = y;
    predictedPositions[base + 2] = z;

    if (velocities) {
      velocities[base] = vx;
      velocities[base + 1] = vy;
      velocities[base + 2] = vz;
    }
  }
}
