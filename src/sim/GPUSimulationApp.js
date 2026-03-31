import { createSimulationConfig } from "./SimulationConfig.js";
import { ParticleState } from "./ParticleState.js";
import { initializeBoxSpawn } from "./SceneFactory.js";
import { poly6 } from "./KernelFunctions.js";

const GPU_SHADER = /* wgsl */ `
struct SimParams {
  params0: vec4<f32>, // dt, h, mass, restDensity
  params1: vec4<f32>, // stiffness, viscosity, velocityDamping, maxSpeed
  params2: vec4<f32>, // boundaryDamping, count, _, _
  gravity: vec4<f32>,
  worldMin: vec4<f32>,
  worldMax: vec4<f32>,
};

@group(0) @binding(0) var<storage, read> posIn: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> velIn: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> posOut: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> velOut: array<vec4<f32>>;
@group(0) @binding(4) var<uniform> sim: SimParams;

const PI: f32 = 3.14159265358979323846;

fn poly6(r2: f32, h: f32) -> f32 {
  let h2 = h * h;
  if (r2 > h2) {
    return 0.0;
  }
  let diff = h2 - r2;
  let h9 = h2 * h2 * h2 * h2 * h;
  let coeff = 315.0 / (64.0 * PI * h9);
  return coeff * diff * diff * diff;
}

fn spikyGrad(rij: vec3<f32>, r: f32, h: f32) -> vec3<f32> {
  if (r <= 1e-5 || r > h) {
    return vec3<f32>(0.0);
  }
  let h6 = h * h * h * h * h * h;
  let coeff = -45.0 / (PI * h6);
  let scale = coeff * (h - r) * (h - r) / r;
  return rij * scale;
}

fn clampSpeed(v: vec3<f32>, maxSpeed: f32) -> vec3<f32> {
  let speed = length(v);
  if (speed <= maxSpeed || speed <= 1e-8) {
    return v;
  }
  return v * (maxSpeed / speed);
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  let count = u32(sim.params2.y + 0.5);
  if (i >= count) {
    return;
  }

  let dt = sim.params0.x;
  let h = sim.params0.y;
  let h2 = h * h;
  let mass = sim.params0.z;
  let restDensity = sim.params0.w;
  let stiffness = sim.params1.x;
  let viscosity = sim.params1.y;
  let velocityDamping = sim.params1.z;
  let maxSpeed = sim.params1.w;
  let gravity = sim.gravity.xyz;

  let pi = posIn[i].xyz;
  let vi = velIn[i].xyz;

  var density = 0.0;
  var j: u32 = 0u;
  loop {
    if (j >= count) { break; }
    let rij = pi - posIn[j].xyz;
    let r2 = dot(rij, rij);
    if (r2 <= h2) {
      density += mass * poly6(r2, h);
    }
    j = j + 1u;
  }

  let pressure = stiffness * max(density - restDensity, 0.0);
  var forcePressure = vec3<f32>(0.0);
  var forceViscosity = vec3<f32>(0.0);
  j = 0u;
  loop {
    if (j >= count) { break; }
    if (j != i) {
      let pj = posIn[j].xyz;
      let rij = pi - pj;
      let r2 = dot(rij, rij);
      if (r2 <= h2) {
        let r = sqrt(max(1e-8, r2));
        let grad = spikyGrad(rij, r, h);
        forcePressure += -pressure * mass * grad / max(1e-4, restDensity);
        let w = poly6(r2, h);
        let vj = velIn[j].xyz;
        forceViscosity += viscosity * mass * (vj - vi) * w;
      }
    }
    j = j + 1u;
  }

  let invRho = 1.0 / max(1e-4, density);
  let accel = gravity + (forcePressure + forceViscosity) * invRho;
  var v = vi + dt * accel;
  v = v * velocityDamping;
  v = clampSpeed(v, maxSpeed);
  var p = pi + dt * v;

  let damping = sim.params2.x;
  if (p.x < sim.worldMin.x) {
    p.x = sim.worldMin.x;
    if (v.x < 0.0) { v.x = -v.x * damping; }
  } else if (p.x > sim.worldMax.x) {
    p.x = sim.worldMax.x;
    if (v.x > 0.0) { v.x = -v.x * damping; }
  }

  if (p.y < sim.worldMin.y) {
    p.y = sim.worldMin.y;
    if (v.y < 0.0) { v.y = -v.y * damping; }
  } else if (p.y > sim.worldMax.y) {
    p.y = sim.worldMax.y;
    if (v.y > 0.0) { v.y = -v.y * damping; }
  }

  if (p.z < sim.worldMin.z) {
    p.z = sim.worldMin.z;
    if (v.z < 0.0) { v.z = -v.z * damping; }
  } else if (p.z > sim.worldMax.z) {
    p.z = sim.worldMax.z;
    if (v.z > 0.0) { v.z = -v.z * damping; }
  }

  posOut[i] = vec4<f32>(p, 1.0);
  velOut[i] = vec4<f32>(v, 0.0);
}
`;

function createVec4DataFromState(particles) {
  const count = particles.count;
  const pos = new Float32Array(count * 4);
  const vel = new Float32Array(count * 4);

  for (let i = 0; i < count; i += 1) {
    const pBase = i * 3;
    const gBase = i * 4;
    pos[gBase] = particles.positions[pBase];
    pos[gBase + 1] = particles.positions[pBase + 1];
    pos[gBase + 2] = particles.positions[pBase + 2];
    pos[gBase + 3] = 1;

    vel[gBase] = particles.velocities[pBase];
    vel[gBase + 1] = particles.velocities[pBase + 1];
    vel[gBase + 2] = particles.velocities[pBase + 2];
    vel[gBase + 3] = 0;
  }

  return { pos, vel };
}

function createVelocityVec4Data(particles) {
  const count = particles.count;
  const vel = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    const pBase = i * 3;
    const gBase = i * 4;
    vel[gBase] = particles.velocities[pBase];
    vel[gBase + 1] = particles.velocities[pBase + 1];
    vel[gBase + 2] = particles.velocities[pBase + 2];
    vel[gBase + 3] = 0;
  }
  return vel;
}

export class GPUSimulationApp {
  static async create(configOverrides = {}) {
    const app = new GPUSimulationApp(configOverrides);
    await app.initializeGPU();
    return app;
  }

  constructor(configOverrides = {}) {
    this.config = createSimulationConfig(configOverrides);
    this.backendName = "gpu";
    this.particles = new ParticleState(this.config.particleCount);
    initializeBoxSpawn(this.config, this.particles);

    this.solver = {
      restDensity: this.estimateRestDensity() * 1.05,
      lastStepTimeMs: 0
    };

    this.device = null;
    this.pipeline = null;
    this.paramBuffer = null;
    this.positionBuffers = [];
    this.velocityBuffers = [];
    this.bindGroups = [];
    this.readbackPositionBuffer = null;
    this.readbackVelocityBuffer = null;
    this.currentIndex = 0;
    this.frameCounter = 0;
    this.byteSize = this.particles.count * 4 * Float32Array.BYTES_PER_ELEMENT;
    this.workgroupSize = 64;
  }

  estimateRestDensity() {
    const { positions, count } = this.particles;
    const h = this.config.smoothingRadius;
    const h2 = h * h;
    const mass = this.config.particleMass;
    const sampleCount = Math.min(count, 512);
    const stride = Math.max(1, Math.floor(count / sampleCount));
    let densitySum = 0;

    for (let s = 0; s < sampleCount; s += 1) {
      const i = Math.min(count - 1, s * stride);
      const iBase = i * 3;
      const ix = positions[iBase];
      const iy = positions[iBase + 1];
      const iz = positions[iBase + 2];

      let density = 0;
      for (let j = 0; j < count; j += 1) {
        const jBase = j * 3;
        const dx = ix - positions[jBase];
        const dy = iy - positions[jBase + 1];
        const dz = iz - positions[jBase + 2];
        const r2 = dx * dx + dy * dy + dz * dz;
        if (r2 <= h2) {
          density += mass * poly6(r2, h);
        }
      }
      densitySum += density;
    }

    return Math.max(1e-4, densitySum / sampleCount);
  }

  async initializeGPU() {
    if (!("gpu" in navigator)) {
      throw new Error("WebGPU not supported in this browser.");
    }

    const adapter = await navigator.gpu.requestAdapter({
      powerPreference: "high-performance"
    });
    if (!adapter) {
      throw new Error("No WebGPU adapter available.");
    }

    this.device = await adapter.requestDevice();
    this.pipeline = this.device.createComputePipeline({
      layout: "auto",
      compute: {
        module: this.device.createShaderModule({ code: GPU_SHADER }),
        entryPoint: "main"
      }
    });

    this.paramBuffer = this.device.createBuffer({
      size: 24 * Float32Array.BYTES_PER_ELEMENT,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });

    for (let i = 0; i < 2; i += 1) {
      this.positionBuffers.push(this.device.createBuffer({
        size: this.byteSize,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
      }));
      this.velocityBuffers.push(this.device.createBuffer({
        size: this.byteSize,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
      }));
    }

    this.readbackPositionBuffer = this.device.createBuffer({
      size: this.byteSize,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
    });
    this.readbackVelocityBuffer = this.device.createBuffer({
      size: this.byteSize,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
    });

    this.buildBindGroups();
    this.uploadStateToGPU();
    this.updateUniformBuffer();
    await this.copyBackToCPU();
  }

  buildBindGroups() {
    this.bindGroups = [
      this.device.createBindGroup({
        layout: this.pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: this.positionBuffers[0] } },
          { binding: 1, resource: { buffer: this.velocityBuffers[0] } },
          { binding: 2, resource: { buffer: this.positionBuffers[1] } },
          { binding: 3, resource: { buffer: this.velocityBuffers[1] } },
          { binding: 4, resource: { buffer: this.paramBuffer } }
        ]
      }),
      this.device.createBindGroup({
        layout: this.pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: this.positionBuffers[1] } },
          { binding: 1, resource: { buffer: this.velocityBuffers[1] } },
          { binding: 2, resource: { buffer: this.positionBuffers[0] } },
          { binding: 3, resource: { buffer: this.velocityBuffers[0] } },
          { binding: 4, resource: { buffer: this.paramBuffer } }
        ]
      })
    ];
  }

  updateUniformBuffer() {
    const dt = this.config.dt / this.config.substeps;
    const params = new Float32Array(24);
    params[0] = dt;
    params[1] = this.config.smoothingRadius;
    params[2] = this.config.particleMass;
    params[3] = this.solver.restDensity;

    params[4] = this.config.gpuStiffness;
    params[5] = this.config.gpuViscosity;
    params[6] = this.config.velocityDamping;
    params[7] = this.config.maxSpeed;

    params[8] = this.config.boundaryDamping;
    params[9] = this.particles.count;

    params[12] = this.config.gravity[0];
    params[13] = this.config.gravity[1];
    params[14] = this.config.gravity[2];

    params[16] = this.config.worldMin[0];
    params[17] = this.config.worldMin[1];
    params[18] = this.config.worldMin[2];

    params[20] = this.config.worldMax[0];
    params[21] = this.config.worldMax[1];
    params[22] = this.config.worldMax[2];

    this.device.queue.writeBuffer(this.paramBuffer, 0, params);
  }

  uploadStateToGPU() {
    const { pos, vel } = createVec4DataFromState(this.particles);
    this.device.queue.writeBuffer(this.positionBuffers[0], 0, pos);
    this.device.queue.writeBuffer(this.positionBuffers[1], 0, pos);
    this.device.queue.writeBuffer(this.velocityBuffers[0], 0, vel);
    this.device.queue.writeBuffer(this.velocityBuffers[1], 0, vel);
    this.currentIndex = 0;
  }

  syncVelocitiesFromCPU() {
    const vel = createVelocityVec4Data(this.particles);
    this.device.queue.writeBuffer(this.velocityBuffers[0], 0, vel);
    this.device.queue.writeBuffer(this.velocityBuffers[1], 0, vel);
  }

  async copyBackToCPU() {
    const encoder = this.device.createCommandEncoder();
    encoder.copyBufferToBuffer(
      this.positionBuffers[this.currentIndex],
      0,
      this.readbackPositionBuffer,
      0,
      this.byteSize
    );
    encoder.copyBufferToBuffer(
      this.velocityBuffers[this.currentIndex],
      0,
      this.readbackVelocityBuffer,
      0,
      this.byteSize
    );
    this.device.queue.submit([encoder.finish()]);
    await this.device.queue.onSubmittedWorkDone();

    await this.readbackPositionBuffer.mapAsync(GPUMapMode.READ);
    const posData = new Float32Array(this.readbackPositionBuffer.getMappedRange());
    for (let i = 0; i < this.particles.count; i += 1) {
      const b3 = i * 3;
      const b4 = i * 4;
      this.particles.positions[b3] = posData[b4];
      this.particles.positions[b3 + 1] = posData[b4 + 1];
      this.particles.positions[b3 + 2] = posData[b4 + 2];
    }
    this.readbackPositionBuffer.unmap();

    await this.readbackVelocityBuffer.mapAsync(GPUMapMode.READ);
    const velData = new Float32Array(this.readbackVelocityBuffer.getMappedRange());
    for (let i = 0; i < this.particles.count; i += 1) {
      const b3 = i * 3;
      const b4 = i * 4;
      this.particles.velocities[b3] = velData[b4];
      this.particles.velocities[b3 + 1] = velData[b4 + 1];
      this.particles.velocities[b3 + 2] = velData[b4 + 2];
    }
    this.readbackVelocityBuffer.unmap();
  }

  async step() {
    const t0 = performance.now();
    const workgroups = Math.ceil(this.particles.count / this.workgroupSize);
    const encoder = this.device.createCommandEncoder();

    for (let sub = 0; sub < this.config.substeps; sub += 1) {
      const pass = encoder.beginComputePass();
      pass.setPipeline(this.pipeline);
      pass.setBindGroup(0, this.bindGroups[this.currentIndex]);
      pass.dispatchWorkgroups(workgroups);
      pass.end();
      this.currentIndex = 1 - this.currentIndex;
    }

    const shouldReadback = (this.frameCounter % this.config.gpuReadbackEverySteps) === 0;
    this.device.queue.submit([encoder.finish()]);
    await this.device.queue.onSubmittedWorkDone();
    if (shouldReadback) {
      await this.copyBackToCPU();
    }

    this.frameCounter += 1;
    this.solver.lastStepTimeMs = performance.now() - t0;
    return this.solver.lastStepTimeMs;
  }

  async reset() {
    initializeBoxSpawn(this.config, this.particles);
    this.solver.restDensity = this.estimateRestDensity() * 1.05;
    this.updateUniformBuffer();
    this.uploadStateToGPU();
    this.frameCounter = 0;
    await this.copyBackToCPU();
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
      lastStepTimeMs: this.solver.lastStepTimeMs,
      restDensity: this.solver.restDensity
    };
  }
}
