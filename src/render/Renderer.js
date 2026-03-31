import { Camera } from "./Camera.js";
import { OrbitController } from "./OrbitController.js";
import { drawParticles } from "./PointRenderer.js";
import { SurfaceRenderer } from "./SurfaceRenderer.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.camera = new Camera();
    this.orbitController = new OrbitController(canvas, this.camera);
    this.surfaceRenderer = new SurfaceRenderer();
    this.renderMode = "surface";
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.surfaceRenderer.resize(width, height);
  }

  setRenderMode(mode) {
    this.renderMode = mode === "points" ? "points" : "surface";
  }

  render(particles, dtSeconds) {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.camera.update(dtSeconds);

    this.ctx.fillStyle = "#f7fbfc";
    this.ctx.fillRect(0, 0, width, height);

    if (this.renderMode === "surface") {
      this.surfaceRenderer.draw(this.ctx, particles, this.camera, width, height);
      this.ctx.globalAlpha = 0.12;
      drawParticles(this.ctx, particles, this.camera, width, height);
      this.ctx.globalAlpha = 1.0;
    } else {
      drawParticles(this.ctx, particles, this.camera, width, height);
    }
  }
}
