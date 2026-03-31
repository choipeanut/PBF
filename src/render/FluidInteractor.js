import { projectParticle } from "./Projection.js";

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function cameraSpaceToWorld(ix, iy, camera) {
  const cp = Math.cos(camera.pitch);
  const sp = Math.sin(camera.pitch);
  const cy = Math.cos(camera.yaw);
  const sy = Math.sin(camera.yaw);

  // Inverse of camera transform: Rx(-pitch) then Ry(-yaw)
  const y1 = cp * iy;
  const z1 = -sp * iy;

  const wx = cy * ix + sy * z1;
  const wy = y1;
  const wz = -sy * ix + cy * z1;
  return [wx, wy, wz];
}

export class FluidInteractor {
  constructor(canvas, getApp, getCamera, onInteraction = null) {
    this.canvas = canvas;
    this.getApp = getApp;
    this.getCamera = getCamera;
    this.onInteraction = onInteraction;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.canvas.addEventListener("pointerdown", (event) => this.onPointerDown(event));
    this.canvas.addEventListener("pointermove", (event) => this.onPointerMove(event));
    this.canvas.addEventListener("pointerup", () => this.onPointerUp());
    this.canvas.addEventListener("pointerleave", () => this.onPointerUp());
  }

  onPointerDown(event) {
    if (event.button !== 0) {
      return;
    }
    this.dragging = true;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
  }

  onPointerMove(event) {
    if (!this.dragging) {
      return;
    }

    const dx = event.clientX - this.lastX;
    const dy = event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;

    const dragLen = Math.hypot(dx, dy);
    if (dragLen < 0.5) {
      return;
    }

    const app = this.getApp();
    if (!app) {
      return;
    }

    const camera = this.getCamera();
    const rect = this.canvas.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const radius = app.config.interactionRadiusPx;
    const strength = app.config.interactionStrength;
    const worldImpulse = cameraSpaceToWorld(dx * strength, -dy * strength, camera);

    const { positions, velocities, count } = app.particles;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    for (let i = 0; i < count; i += 1) {
      const projected = projectParticle(positions, i, camera, width, height);
      if (!projected) {
        continue;
      }

      const dist = Math.hypot(projected[0] - px, projected[1] - py);
      if (dist > radius) {
        continue;
      }

      const w = clamp01(1 - dist / radius);
      const weight = w * w;
      const base = i * 3;
      velocities[base] += worldImpulse[0] * weight;
      velocities[base + 1] += worldImpulse[1] * weight;
      velocities[base + 2] += worldImpulse[2] * weight;
    }

    if (this.onInteraction) {
      this.onInteraction(app);
    }
  }

  onPointerUp() {
    this.dragging = false;
  }
}
