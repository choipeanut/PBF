import { projectParticle } from "./Projection.js";

function clamp(value, minValue, maxValue) {
  return Math.max(minValue, Math.min(maxValue, value));
}

export class SurfaceRenderer {
  constructor() {
    this.scale = 0.65;
    this.accumCanvas = document.createElement("canvas");
    this.accumCtx = this.accumCanvas.getContext("2d");
    this.width = 0;
    this.height = 0;
  }

  resize(width, height) {
    const sw = Math.max(32, Math.floor(width * this.scale));
    const sh = Math.max(32, Math.floor(height * this.scale));
    if (sw === this.width && sh === this.height) {
      return;
    }

    this.width = sw;
    this.height = sh;
    this.accumCanvas.width = sw;
    this.accumCanvas.height = sh;
  }

  draw(ctx, particles, camera, width, height) {
    this.resize(width, height);

    const aCtx = this.accumCtx;
    aCtx.clearRect(0, 0, this.width, this.height);
    aCtx.globalCompositeOperation = "lighter";

    const { positions, count } = particles;
    for (let i = 0; i < count; i += 1) {
      const projected = projectParticle(positions, i, camera, width, height);
      if (!projected) {
        continue;
      }

      const [sx, sy, scale] = projected;
      const ax = sx * this.scale;
      const ay = sy * this.scale;
      const radius = clamp(1.4 + scale * 0.024, 2.4, 8.0) * this.scale * 3.2;

      const gradient = aCtx.createRadialGradient(ax, ay, 0, ax, ay, radius);
      gradient.addColorStop(0, "rgba(30, 120, 150, 0.42)");
      gradient.addColorStop(0.6, "rgba(30, 120, 150, 0.18)");
      gradient.addColorStop(1, "rgba(30, 120, 150, 0.0)");
      aCtx.fillStyle = gradient;
      aCtx.beginPath();
      aCtx.arc(ax, ay, radius, 0, Math.PI * 2);
      aCtx.fill();
    }

    ctx.save();
    ctx.filter = "blur(3px) contrast(280%) saturate(170%)";
    ctx.globalAlpha = 1.0;
    ctx.drawImage(this.accumCanvas, 0, 0, width, height);
    ctx.globalCompositeOperation = "screen";
    ctx.filter = "blur(1px) saturate(180%)";
    ctx.globalAlpha = 0.35;
    ctx.drawImage(this.accumCanvas, 0, 0, width, height);
    ctx.restore();
  }
}
