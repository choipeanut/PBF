function allocVec3Array(count) {
  return new Float32Array(count * 3);
}

export class ParticleState {
  constructor(count) {
    if (!Number.isInteger(count) || count <= 0) {
      throw new Error(`ParticleState count must be positive integer, received ${count}`);
    }

    this.count = count;
    this.positions = allocVec3Array(count);
    this.predictedPositions = allocVec3Array(count);
    this.velocities = allocVec3Array(count);
    this.lambdas = new Float32Array(count);
    this.densities = new Float32Array(count);
    this.neighborCounts = new Uint16Array(count);
    this.neighborIndices = Array.from({ length: count }, () => []);
  }

  clearPerStepBuffers() {
    this.lambdas.fill(0);
    this.densities.fill(0);
    this.neighborCounts.fill(0);
    for (let i = 0; i < this.count; i += 1) {
      this.neighborIndices[i].length = 0;
    }
  }

  copyPredictedToPositions() {
    this.positions.set(this.predictedPositions);
  }

  resetVelocities() {
    this.velocities.fill(0);
  }
}
