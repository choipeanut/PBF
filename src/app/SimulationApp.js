import { createSimulationConfig } from "../sim/SimulationConfig.js";
import { ParticleState } from "../sim/ParticleState.js";
import { initializeBoxSpawn } from "../sim/SceneFactory.js";
import { PBFSolver } from "../sim/PBFSolver.js";

export class SimulationApp {
  constructor(configOverrides = {}) {
    this.config = createSimulationConfig(configOverrides);
    this.backendName = "cpu";
    this.particles = new ParticleState(this.config.particleCount);
    initializeBoxSpawn(this.config, this.particles);
    this.solver = new PBFSolver(this.config, this.particles);
  }

  reset() {
    initializeBoxSpawn(this.config, this.particles);
    this.solver.previousVelocities.fill(0);
    this.solver.calibrateRestDensity();
  }

  step() {
    return this.solver.step();
  }

  getSnapshot() {
    return {
      particleCount: this.particles.count,
      firstPosition: [
        this.particles.positions[0],
        this.particles.positions[1],
        this.particles.positions[2]
      ],
      firstVelocity: [
        this.particles.velocities[0],
        this.particles.velocities[1],
        this.particles.velocities[2]
      ],
      lastStepTimeMs: this.solver.lastStepTimeMs
      ,
      restDensity: this.solver.restDensity
    };
  }
}
