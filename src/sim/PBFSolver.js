import { SpatialHash } from "./SpatialHash.js";
import { poly6, spikyGradient } from "./KernelFunctions.js";
import { applyBoundaryConstraints } from "./BoundaryHandler.js";

function clampVectorMagnitude(x, y, z, maxLength) {
  const length = Math.hypot(x, y, z);
  if (length <= maxLength || length <= 1e-10) {
    return [x, y, z];
  }
  const scale = maxLength / length;
  return [x * scale, y * scale, z * scale];
}

export class PBFSolver {
  constructor(config, particles) {
    this.config = config;
    this.particles = particles;
    this.spatialHash = new SpatialHash(config.smoothingRadius);
    this.deltaPositions = new Float32Array(particles.count * 3);
    this.previousVelocities = new Float32Array(particles.count * 3);
    this.lastStepTimeMs = 0;
    this.restDensity = config.restDensity;
    this.calibrateRestDensity();
  }

  calibrateRestDensity() {
    if (!this.config.autoRestDensity) {
      return;
    }

    this.rebuildNeighbors();
    this.computeDensities();
    const d = this.particles.densities;
    let sum = 0;
    for (let i = 0; i < d.length; i += 1) {
      sum += d[i];
    }
    const avg = d.length > 0 ? sum / d.length : this.config.restDensity;
    // Slightly over target to keep the fluid volume coherent.
    this.restDensity = Math.max(1e-4, avg * 1.05);
  }

  applyExternalForces(dt) {
    const { velocities } = this.particles;
    const gx = this.config.gravity[0];
    const gy = this.config.gravity[1];
    const gz = this.config.gravity[2];

    for (let i = 0; i < this.particles.count; i += 1) {
      const base = i * 3;
      velocities[base] += dt * gx;
      velocities[base + 1] += dt * gy;
      velocities[base + 2] += dt * gz;
    }
  }

  predictPositions(dt) {
    const { positions, predictedPositions, velocities } = this.particles;

    for (let i = 0; i < this.particles.count; i += 1) {
      const base = i * 3;
      predictedPositions[base] = positions[base] + dt * velocities[base];
      predictedPositions[base + 1] = positions[base + 1] + dt * velocities[base + 1];
      predictedPositions[base + 2] = positions[base + 2] + dt * velocities[base + 2];
    }
  }

  rebuildNeighbors() {
    const { predictedPositions, neighborIndices, neighborCounts } = this.particles;
    this.spatialHash.build(predictedPositions, this.particles.count);
    this.spatialHash.computeNeighbors(
      predictedPositions,
      this.particles.count,
      this.config.smoothingRadius,
      neighborIndices,
      neighborCounts
    );
  }

  computeDensities() {
    const { predictedPositions, densities, neighborIndices } = this.particles;
    const h = this.config.smoothingRadius;
    const mass = this.config.particleMass;
    const selfContribution = mass * poly6(0, h);

    for (let i = 0; i < this.particles.count; i += 1) {
      const baseI = i * 3;
      const pix = predictedPositions[baseI];
      const piy = predictedPositions[baseI + 1];
      const piz = predictedPositions[baseI + 2];

      let density = selfContribution;
      const neighbors = neighborIndices[i];

      for (let n = 0; n < neighbors.length; n += 1) {
        const j = neighbors[n];
        const baseJ = j * 3;
        const dx = pix - predictedPositions[baseJ];
        const dy = piy - predictedPositions[baseJ + 1];
        const dz = piz - predictedPositions[baseJ + 2];
        const r2 = dx * dx + dy * dy + dz * dz;
        density += mass * poly6(r2, h);
      }

      densities[i] = density;
    }
  }

  computeLambdas() {
    const { predictedPositions, densities, lambdas, neighborIndices } = this.particles;
    const h = this.config.smoothingRadius;
    const restDensity = this.restDensity;
    const mass = this.config.particleMass;
    const epsilon = this.config.lambdaEpsilon;
    const gradScale = mass / restDensity;

    for (let i = 0; i < this.particles.count; i += 1) {
      const baseI = i * 3;
      const pix = predictedPositions[baseI];
      const piy = predictedPositions[baseI + 1];
      const piz = predictedPositions[baseI + 2];

      let gradIX = 0;
      let gradIY = 0;
      let gradIZ = 0;
      let sumGradSq = 0;
      const neighbors = neighborIndices[i];

      for (let n = 0; n < neighbors.length; n += 1) {
        const j = neighbors[n];
        const baseJ = j * 3;
        const dx = pix - predictedPositions[baseJ];
        const dy = piy - predictedPositions[baseJ + 1];
        const dz = piz - predictedPositions[baseJ + 2];
        const r = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const [gx, gy, gz] = spikyGradient(dx, dy, dz, r, h);

        const gX = gradScale * gx;
        const gY = gradScale * gy;
        const gZ = gradScale * gz;
        gradIX += gX;
        gradIY += gY;
        gradIZ += gZ;
        sumGradSq += gX * gX + gY * gY + gZ * gZ;
      }

      sumGradSq += gradIX * gradIX + gradIY * gradIY + gradIZ * gradIZ;
      const densityConstraint = densities[i] / restDensity - 1.0;
      let constraint = this.config.compressionOnlyConstraint
        ? Math.max(0, densityConstraint)
        : densityConstraint;

      if (neighbors.length < this.config.minConstraintNeighbors) {
        constraint = 0;
      }

      let lambda = -constraint / (sumGradSq + epsilon);
      if (lambda < this.config.lambdaMin) {
        lambda = this.config.lambdaMin;
      } else if (lambda > this.config.lambdaMax) {
        lambda = this.config.lambdaMax;
      }
      lambdas[i] = lambda;
    }
  }

  computeDeltaPositions() {
    const { predictedPositions, lambdas, neighborIndices } = this.particles;
    const h = this.config.smoothingRadius;
    const restDensity = this.restDensity;
    const qh = this.config.scorrQ * h;
    const wq = poly6(qh * qh, h) + 1e-9;

    this.deltaPositions.fill(0);

    for (let i = 0; i < this.particles.count; i += 1) {
      const baseI = i * 3;
      const pix = predictedPositions[baseI];
      const piy = predictedPositions[baseI + 1];
      const piz = predictedPositions[baseI + 2];

      let dpx = 0;
      let dpy = 0;
      let dpz = 0;
      const neighbors = neighborIndices[i];

      for (let n = 0; n < neighbors.length; n += 1) {
        const j = neighbors[n];
        const baseJ = j * 3;
        const dx = pix - predictedPositions[baseJ];
        const dy = piy - predictedPositions[baseJ + 1];
        const dz = piz - predictedPositions[baseJ + 2];
        const r2 = dx * dx + dy * dy + dz * dz;
        const r = Math.sqrt(r2);
        const [gx, gy, gz] = spikyGradient(dx, dy, dz, r, h);
        const w = poly6(r2, h);
        const scorr = -this.config.scorrK * Math.pow(w / wq, this.config.scorrN);

        const s = lambdas[i] + lambdas[j] + scorr;
        dpx += s * gx;
        dpy += s * gy;
        dpz += s * gz;
      }

      this.deltaPositions[baseI] = (dpx / restDensity) * this.config.deltaRelaxation;
      this.deltaPositions[baseI + 1] = (dpy / restDensity) * this.config.deltaRelaxation;
      this.deltaPositions[baseI + 2] = (dpz / restDensity) * this.config.deltaRelaxation;

      const [cx, cy, cz] = clampVectorMagnitude(
        this.deltaPositions[baseI],
        this.deltaPositions[baseI + 1],
        this.deltaPositions[baseI + 2],
        this.config.maxPositionDelta
      );
      this.deltaPositions[baseI] = cx;
      this.deltaPositions[baseI + 1] = cy;
      this.deltaPositions[baseI + 2] = cz;
    }
  }

  applyDeltaPositions() {
    const { predictedPositions } = this.particles;

    for (let i = 0; i < this.particles.count; i += 1) {
      const base = i * 3;
      predictedPositions[base] += this.deltaPositions[base];
      predictedPositions[base + 1] += this.deltaPositions[base + 1];
      predictedPositions[base + 2] += this.deltaPositions[base + 2];
    }
  }

  updateVelocityAndCommitPositions() {
    const dt = this.config.dt / this.config.substeps;
    const { positions, predictedPositions, velocities } = this.particles;
    const invDt = 1 / dt;

    for (let i = 0; i < this.particles.count; i += 1) {
      const base = i * 3;
      const rawVx = (predictedPositions[base] - positions[base]) * invDt;
      const rawVy = (predictedPositions[base + 1] - positions[base + 1]) * invDt;
      const rawVz = (predictedPositions[base + 2] - positions[base + 2]) * invDt;

      const smooth = this.config.velocitySmoothing;
      velocities[base] = (1 - smooth) * rawVx + smooth * this.previousVelocities[base];
      velocities[base + 1] = (1 - smooth) * rawVy + smooth * this.previousVelocities[base + 1];
      velocities[base + 2] = (1 - smooth) * rawVz + smooth * this.previousVelocities[base + 2];

      velocities[base] *= this.config.velocityDamping;
      velocities[base + 1] *= this.config.velocityDamping;
      velocities[base + 2] *= this.config.velocityDamping;

      const [vx, vy, vz] = clampVectorMagnitude(
        velocities[base],
        velocities[base + 1],
        velocities[base + 2],
        this.config.maxSpeed
      );
      velocities[base] = vx;
      velocities[base + 1] = vy;
      velocities[base + 2] = vz;
    }

    applyBoundaryConstraints(this.config, predictedPositions, velocities);
    this.applyXsphViscosity();
    this.applyFloorStick();
    this.previousVelocities.set(velocities);
    positions.set(predictedPositions);
  }

  applyFloorStick() {
    const { predictedPositions, velocities } = this.particles;
    const floorY = this.config.worldMin[1];
    const stickY = floorY + this.config.floorStickHeight;
    const threshold = this.config.floorStickSpeed;

    for (let i = 0; i < this.particles.count; i += 1) {
      const base = i * 3;
      const y = predictedPositions[base + 1];
      if (y > stickY) {
        continue;
      }

      const vx = velocities[base];
      const vy = velocities[base + 1];
      const vz = velocities[base + 2];
      const speed = Math.hypot(vx, vy, vz);
      if (speed < threshold) {
        predictedPositions[base + 1] = floorY;
        velocities[base] = 0;
        velocities[base + 1] = 0;
        velocities[base + 2] = 0;
      }
    }
  }

  applyXsphViscosity() {
    const c = this.config.xsphViscosity;
    if (c <= 0) {
      return;
    }

    const { velocities, predictedPositions, neighborIndices, densities } = this.particles;
    const mass = this.config.particleMass;
    const out = new Float32Array(velocities.length);
    out.set(velocities);
    const h = this.config.smoothingRadius;

    for (let i = 0; i < this.particles.count; i += 1) {
      const baseI = i * 3;
      const pix = predictedPositions[baseI];
      const piy = predictedPositions[baseI + 1];
      const piz = predictedPositions[baseI + 2];
      const vix = velocities[baseI];
      const viy = velocities[baseI + 1];
      const viz = velocities[baseI + 2];

      let dvx = 0;
      let dvy = 0;
      let dvz = 0;
      const neighbors = neighborIndices[i];

      for (let n = 0; n < neighbors.length; n += 1) {
        const j = neighbors[n];
        const baseJ = j * 3;
        const dx = pix - predictedPositions[baseJ];
        const dy = piy - predictedPositions[baseJ + 1];
        const dz = piz - predictedPositions[baseJ + 2];
        const w = poly6(dx * dx + dy * dy + dz * dz, h);
        const rhoJ = Math.max(1e-8, densities[j]);
        const factor = (mass / rhoJ) * w;

        dvx += (velocities[baseJ] - vix) * factor;
        dvy += (velocities[baseJ + 1] - viy) * factor;
        dvz += (velocities[baseJ + 2] - viz) * factor;
      }

      out[baseI] += c * dvx;
      out[baseI + 1] += c * dvy;
      out[baseI + 2] += c * dvz;

      const [vx, vy, vz] = clampVectorMagnitude(
        out[baseI],
        out[baseI + 1],
        out[baseI + 2],
        this.config.maxSpeed
      );
      out[baseI] = vx;
      out[baseI + 1] = vy;
      out[baseI + 2] = vz;
    }

    velocities.set(out);
  }

  step() {
    const t0 = Date.now();
    const dt = this.config.dt / this.config.substeps;

    for (let sub = 0; sub < this.config.substeps; sub += 1) {
      this.particles.clearPerStepBuffers();

      this.applyExternalForces(dt);
      this.predictPositions(dt);
      this.rebuildNeighbors();

      for (let iter = 0; iter < this.config.solverIterations; iter += 1) {
        this.computeDensities();
        this.computeLambdas();
        this.computeDeltaPositions();
        this.applyDeltaPositions();
        applyBoundaryConstraints(this.config, this.particles.predictedPositions, null);
        this.rebuildNeighbors();
      }

      this.updateVelocityAndCommitPositions();
    }
    this.lastStepTimeMs = Date.now() - t0;
    return this.lastStepTimeMs;
  }
}
